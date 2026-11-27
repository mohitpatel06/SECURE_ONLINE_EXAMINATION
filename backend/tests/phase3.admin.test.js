import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import Question from '../src/models/Question.js';
import Exam from '../src/models/Exam.js';

test.after(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

async function withServer(run) {
  await connectDB();
  const server = app.listen(0);
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('Phase 3: Admin Question Bank, Import, Exam Lifecycle & Student Integration', async () => {
  await withServer(async (base) => {
    // 1. Obtain Admin Token
    const adminLoginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@secureexam.edu',
        password: 'Admin@Secure2026',
        expectedRole: 'admin',
      }),
    });
    assert.equal(adminLoginRes.status, 200);
    const { token: adminToken } = await adminLoginRes.json();
    const adminHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };

    // 2. Obtain Student Token (Rahul Sharma - approved student)
    const studentLoginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'rahul.sharma@gmail.com',
        password: 'Password@123',
        expectedRole: 'student',
      }),
    });
    assert.equal(studentLoginRes.status, 200);
    const { token: studentToken } = await studentLoginRes.json();
    const studentHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${studentToken}`,
    };

    // 3. Security: Student cannot access Admin Question or Exam endpoints
    const studentOnQuestionsRes = await fetch(`${base}/api/admin/questions`, { headers: studentHeaders });
    assert.equal(studentOnQuestionsRes.status, 403);

    const studentOnExamsRes = await fetch(`${base}/api/admin/exams`, { headers: studentHeaders });
    assert.equal(studentOnExamsRes.status, 403);

    let q1Id = null;
    let importedQIds = [];
    let examId = null;

    try {
      // 4. Create Question via Admin API
      const createQRes = await fetch(`${base}/api/admin/questions`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          questionText: 'Which protocol is used for secure communication over the Internet?',
          options: ['HTTP', 'HTTPS', 'FTP', 'Telnet'],
          correctOptionIndex: 1,
          subject: 'Computer Networks',
          unit: 'Network Security',
          difficulty: 'easy',
          marks: 2,
          explanation: 'HTTPS encrypts HTTP traffic using TLS/SSL.',
        }),
      });
      assert.equal(createQRes.status, 201);
      const q1Data = await createQRes.json();
      q1Id = q1Data.question._id;
      assert.equal(q1Data.question.marks, 2);
      assert.equal(q1Data.question.correctOptionIndex, 1);

      // 5. Update Question
      const updateQRes = await fetch(`${base}/api/admin/questions/${q1Id}`, {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({
          questionText: 'Which protocol provides end-to-end encrypted web browsing?',
          options: ['HTTP', 'HTTPS', 'FTP', 'Telnet'],
          correctOptionIndex: 1,
          subject: 'Computer Networks',
          unit: 'Network Security',
          difficulty: 'medium',
          marks: 2,
          explanation: 'HTTPS with TLS provides encryption and authentication.',
        }),
      });
      assert.equal(updateQRes.status, 200);
      const updatedQData = await updateQRes.json();
      assert.equal(updatedQData.question.difficulty, 'medium');

      // 6. Bulk Import Questions with Validation
      const importRes = await fetch(`${base}/api/admin/questions/import`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          questions: [
            {
              Question: 'What does TCP stand for?',
              'Option A': 'Transmission Control Protocol',
              'Option B': 'Transfer Core Protocol',
              'Option C': 'Telecommunication Channel Protocol',
              'Option D': 'Terminal Connection Port',
              'Correct Option': 'A',
              Subject: 'Computer Networks',
              Topic: 'Transport Layer',
              Difficulty: 'easy',
              Marks: 1,
            },
            {
              Question: 'What is the default port for DNS queries?',
              'Option A': '80',
              'Option B': '443',
              'Option C': '53',
              'Option D': '25',
              'Correct Option': 'C',
              Subject: 'Computer Networks',
              Topic: 'Application Layer',
              Difficulty: 'medium',
              Marks: 1,
            },
            // Invalid row (missing question text)
            {
              Question: '',
              'Option A': 'A',
              'Option B': 'B',
              'Correct Option': 'A',
            },
          ],
        }),
      });
      assert.equal(importRes.status, 200);
      const importData = await importRes.json();
      assert.equal(importData.successCount, 2);
      assert.equal(importData.failureCount, 1);
      assert.ok(importData.errors.some((e) => e.row === 3));

      // 7. Get Questions List
      const getQuestionsRes = await fetch(`${base}/api/admin/questions?subject=Computer%20Networks`, {
        headers: adminHeaders,
      });
      assert.equal(getQuestionsRes.status, 200);
      const questionsListData = await getQuestionsRes.json();
      assert.ok(questionsListData.questions.length >= 3);
      importedQIds = questionsListData.questions.map((q) => q._id);

      // 8. Exam Creation Validation: Fail if end time <= start time
      const invalidScheduleRes = await fetch(`${base}/api/admin/exams`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          title: 'Midterm Examination 2026',
          subject: 'Computer Networks',
          durationMinutes: 60,
          questions: [q1Id],
          startTime: '2026-10-20T10:00:00Z',
          endTime: '2026-10-20T09:00:00Z', // Before start time
        }),
      });
      assert.equal(invalidScheduleRes.status, 400);

      // 9. Create Valid Exam Draft
      const now = new Date();
      const startTime = new Date(now.getTime() - 5 * 60 * 1000).toISOString(); // Started 5 mins ago (active)
      const endTime = new Date(now.getTime() + 120 * 60 * 1000).toISOString(); // Ends in 2 hours

      const createExamRes = await fetch(`${base}/api/admin/exams`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          title: 'Network Security Certification Exam',
          subject: 'Computer Networks',
          course: 'B.Tech',
          branch: 'Computer Science & Engineering', // Matches Rahul Sharma
          semester: 'Semester 6',
          instructions: 'Read questions carefully. Tab switching is strictly proctored.',
          durationMinutes: 90,
          questions: [q1Id, importedQIds[0]],
          passingMarks: 1,
          startTime,
          endTime,
        }),
      });
      assert.equal(createExamRes.status, 201);
      const examData = await createExamRes.json();
      examId = examData.exam._id;
      assert.equal(examData.exam.status, 'draft');
      assert.equal(examData.exam.isPublished, false);

      // 10. Student CANNOT see draft exam
      const studentBeforePublishRes = await fetch(`${base}/api/exams/published`, { headers: studentHeaders });
      assert.equal(studentBeforePublishRes.status, 200);
      const studentBeforeData = await studentBeforePublishRes.json();
      assert.equal(studentBeforeData.exams.some((e) => e._id === examId), false);

      // 11. Publish Exam
      const publishRes = await fetch(`${base}/api/admin/exams/${examId}/publish`, {
        method: 'PATCH',
        headers: adminHeaders,
      });
      assert.equal(publishRes.status, 200);
      const publishedExamData = await publishRes.json();
      assert.equal(publishedExamData.exam.isPublished, true);
      assert.equal(publishedExamData.exam.status, 'ongoing');

      // 12. Student Integration: Student can now see the published ongoing exam
      const studentAfterPublishRes = await fetch(`${base}/api/exams/published`, { headers: studentHeaders });
      assert.equal(studentAfterPublishRes.status, 200);
      const studentAfterData = await studentAfterPublishRes.json();
      const foundExam = studentAfterData.exams.find((e) => e._id === examId);
      assert.ok(foundExam, 'Student should see the published exam');
      assert.equal(foundExam.title, 'Network Security Certification Exam');
      assert.equal(foundExam.isLive, true);

      // Security Check: Ensure question answers are NOT leaked to student
      assert.equal(foundExam.correctOptionIndex, undefined);
      assert.equal(foundExam.explanation, undefined);

      // 13. Cancel Exam
      const cancelRes = await fetch(`${base}/api/admin/exams/${examId}/cancel`, {
        method: 'PATCH',
        headers: adminHeaders,
      });
      assert.equal(cancelRes.status, 200);
      const cancelData = await cancelRes.json();
      assert.equal(cancelData.exam.status, 'cancelled');
      assert.equal(cancelData.exam.isPublished, false);
    } finally {
      // 14. Always clean up test exam & questions
      if (examId) await Exam.findByIdAndDelete(examId);
      if (q1Id) await Question.findByIdAndDelete(q1Id);
      for (const qid of importedQIds) {
        await Question.findByIdAndDelete(qid);
      }
    }
  });
});

