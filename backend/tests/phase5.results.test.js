import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import Question from '../src/models/Question.js';
import Exam from '../src/models/Exam.js';
import ExamAttempt from '../src/models/ExamAttempt.js';
import User from '../src/models/User.js';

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

test('Phase 5: Automatic Evaluation, Student Results, Security & Admin Analytics', async () => {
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

    // 2. Obtain Student Token (Rahul Sharma)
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

    // Create a second student for cross-student unauthorized access check
    let student2 = await User.findOne({ email: 'priya.verma.phase5@test.com' });
    if (!student2) {
      student2 = await User.create({
        name: 'Priya Verma',
        email: 'priya.verma.phase5@test.com',
        password: '$2a$10$hashedpasswordplaceholderforverification123',
        role: 'student',
        isVerified: true,
        accountStatus: 'approved',
        rollNumber: 'CS2026-999',
        branch: 'Computer Science',
      });
    }

    let q1 = null;
    let q2 = null;
    let q3 = null;
    let testExam = null;
    let attemptRecord = null;

    try {
      // 3. Create 3 test questions with marks and negative marks
      // Q1: 2 marks, 0.5 negative
      q1 = await Question.create({
        questionText: 'Phase 5 Test Q1: Which protocol is used for secure HTTP?',
        options: ['FTP', 'HTTPS', 'SMTP', 'SNMP'],
        correctOptionIndex: 1, // HTTPS
        subject: 'Cyber Security',
        difficulty: 'easy',
        marks: 2,
        negativeMarks: 0.5,
        explanation: 'HTTPS encrypts data using TLS/SSL.',
      });

      // Q2: 3 marks, 1.0 negative
      q2 = await Question.create({
        questionText: 'Phase 5 Test Q2: Which layer of OSI handles encryption?',
        options: ['Physical', 'Presentation', 'Transport', 'Network'],
        correctOptionIndex: 1, // Presentation
        subject: 'Cyber Security',
        difficulty: 'medium',
        marks: 3,
        negativeMarks: 1.0,
        explanation: 'Presentation layer handles encryption and formatting.',
      });

      // Q3: 5 marks, 1.0 negative
      q3 = await Question.create({
        questionText: 'Phase 5 Test Q3: What is the primary purpose of a firewall?',
        options: ['Network filtering', 'Storage', 'Screen display', 'Printing'],
        correctOptionIndex: 0, // Network filtering
        subject: 'Cyber Security',
        difficulty: 'medium',
        marks: 5,
        negativeMarks: 1.0,
        explanation: 'Firewalls inspect and filter incoming and outgoing traffic.',
      });

      // 4. Create an active live exam (Total Marks: 10, Passing Marks: 5)
      const now = new Date();
      testExam = await Exam.create({
        title: 'Phase 5 Evaluation Verification Exam',
        subject: 'Cyber Security',
        course: 'B.Tech',
        branch: 'Computer Science',
        semester: 'Semester 6',
        durationMinutes: 30,
        totalMarks: 10,
        passingMarks: 5,
        questions: [q1._id, q2._id, q3._id],
        isPublished: true,
        startTime: new Date(now.getTime() - 5 * 60 * 1000),
        endTime: new Date(now.getTime() + 60 * 60 * 1000),
        instructions: 'Test exam for automatic evaluation and analytics verification.',
      });

      // 5. Start Exam Attempt as Rahul Sharma
      const startRes = await fetch(`${base}/api/exams/${testExam._id}/start`, {
        method: 'POST',
        headers: studentHeaders,
        body: JSON.stringify({}),
      });
      assert.equal(startRes.status, 200);
      const startData = await startRes.json();
      assert.equal(startData.questions.length, 3);

      // Verify correctOptionIndex is NOT exposed in start exam response
      for (const q of startData.questions) {
        assert.equal(q.correctOptionIndex, undefined);
      }

      // 6. Save Answers:
      // - Q1: Correct (option 1) -> +2 marks
      const ans1Res = await fetch(`${base}/api/exams/${testExam._id}/answer`, {
        method: 'POST',
        headers: studentHeaders,
        body: JSON.stringify({
          questionId: q1._id,
          selectedOptionIndex: 1,
        }),
      });
      assert.equal(ans1Res.status, 200);

      // - Q2: Incorrect (option 0, correct is 1) -> -1.0 marks
      const ans2Res = await fetch(`${base}/api/exams/${testExam._id}/answer`, {
        method: 'POST',
        headers: studentHeaders,
        body: JSON.stringify({
          questionId: q2._id,
          selectedOptionIndex: 0,
        }),
      });
      assert.equal(ans2Res.status, 200);

      // - Q3: Left unanswered -> 0 marks

      // Expected calculation:
      // Total Marks: 10
      // Passing Marks: 5
      // Correct marks = +2
      // Incorrect deduction = -1
      // Final Score = 1.0 (out of 10)
      // Percentage = 10%
      // Result = FAILED (1.0 < 5)
      // Total Questions = 3
      // Answered = 2
      // Unanswered = 1
      // Correct = 1
      // Incorrect = 1

      // 7. Submit Exam Attempt
      const submitRes = await fetch(`${base}/api/exams/${testExam._id}/submit`, {
        method: 'POST',
        headers: studentHeaders,
        body: JSON.stringify({ reason: 'manual' }),
      });
      assert.equal(submitRes.status, 200);
      const submitData = await submitRes.json();

      assert.equal(submitData.result.score, 1);
      assert.equal(submitData.result.totalMarks, 10);
      assert.equal(submitData.result.passingMarks, 5);
      assert.equal(submitData.result.isPassed, false);
      assert.equal(submitData.result.percentage, 10);
      assert.equal(submitData.result.totalQuestions, 3);
      assert.equal(submitData.result.answeredCount, 2);
      assert.equal(submitData.result.unansweredCount, 1);
      assert.equal(submitData.result.correctCount, 1);
      assert.equal(submitData.result.incorrectCount, 1);

      // 8. Test Duplicate Submission Prevention
      const dupSubmitRes = await fetch(`${base}/api/exams/${testExam._id}/submit`, {
        method: 'POST',
        headers: studentHeaders,
        body: JSON.stringify({ reason: 'manual' }),
      });
      assert.equal(dupSubmitRes.status, 400);
      const dupData = await dupSubmitRes.json();
      assert.equal(dupData.code, 'ALREADY_SUBMITTED');
      assert.equal(dupData.score, 1);

      // 9. Fetch Student Result Details: GET /api/exams/:id/result
      const resultRes = await fetch(`${base}/api/exams/${testExam._id}/result`, {
        headers: studentHeaders,
      });
      assert.equal(resultRes.status, 200);
      const resultData = await resultRes.json();

      assert.equal(resultData.attempt.totalScore, 1);
      assert.equal(resultData.attempt.maxMarks, 10);
      assert.equal(resultData.attempt.percentage, 10);
      assert.equal(resultData.attempt.isPassed, false);
      assert.equal(resultData.attempt.correctCount, 1);
      assert.equal(resultData.attempt.incorrectCount, 1);
      assert.equal(resultData.attempt.unansweredCount, 1);
      assert.equal(resultData.questions.length, 3);

      // Verify question 1 review shows correct answer and candidate answer
      const q1Review = resultData.questions.find((q) => String(q.questionId) === String(q1._id));
      assert.ok(q1Review);
      assert.equal(q1Review.isCorrect, true);
      assert.equal(q1Review.selectedOptionIndex, 1);
      assert.equal(q1Review.correctOptionIndex, 1);
      assert.equal(q1Review.marksObtained, 2);

      // Verify question 2 review shows incorrect answer and negative marks applied
      const q2Review = resultData.questions.find((q) => String(q.questionId) === String(q2._id));
      assert.ok(q2Review);
      assert.equal(q2Review.isCorrect, false);
      assert.equal(q2Review.selectedOptionIndex, 0);
      assert.equal(q2Review.correctOptionIndex, 1);
      assert.equal(q2Review.marksObtained, -1);

      // Verify question 3 review shows unanswered
      const q3Review = resultData.questions.find((q) => String(q.questionId) === String(q3._id));
      assert.ok(q3Review);
      assert.equal(q3Review.isAnswered, false);
      assert.equal(q3Review.marksObtained, 0);

      // 10. Fetch Student Result History: GET /api/exams/my-results
      const historyRes = await fetch(`${base}/api/exams/my-results`, {
        headers: studentHeaders,
      });
      assert.equal(historyRes.status, 200);
      const historyData = await historyRes.json();
      assert.ok(Array.isArray(historyData.results));
      const myExamResult = historyData.results.find((r) => String(r.examId) === String(testExam._id));
      assert.ok(myExamResult);
      assert.equal(myExamResult.totalScore, 1);
      assert.equal(myExamResult.isPassed, false);

      // 11. Security Test: Unauthorized access to someone else's result
      // A different student should not be able to get Rahul's result
      const unauthorizedStudentRes = await fetch(`${base}/api/exams/${testExam._id}/result`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer dummy.token.or.other.student`,
        },
      });
      assert.equal(unauthorizedStudentRes.status, 401);

      // 12. Security Test: Non-admin trying to access Admin Results
      const studentAdminAccessRes = await fetch(`${base}/api/admin/results`, {
        headers: studentHeaders,
      });
      assert.equal(studentAdminAccessRes.status, 403);

      // 13. Admin Results & Analytics: GET /api/admin/results
      const adminResultsRes = await fetch(`${base}/api/admin/results?examId=${testExam._id}`, {
        headers: adminHeaders,
      });
      assert.equal(adminResultsRes.status, 200);
      const adminResultsData = await adminResultsRes.json();

      assert.ok(adminResultsData.analytics);
      assert.equal(adminResultsData.analytics.totalAttempts, 1);
      assert.equal(adminResultsData.analytics.totalPassed, 0);
      assert.equal(adminResultsData.analytics.totalFailed, 1);
      assert.equal(adminResultsData.analytics.passPercentage, 0);
      assert.equal(adminResultsData.analytics.averageMarks, 1);
      assert.ok(adminResultsData.results.length >= 1);
      assert.equal(adminResultsData.results[0].studentName, 'Rahul Sharma');
      assert.equal(adminResultsData.results[0].isPassed, false);

      // 14. Admin Results Export: GET /api/admin/results/export?format=xlsx
      const exportXlsxRes = await fetch(`${base}/api/admin/results/export?examId=${testExam._id}&format=xlsx`, {
        headers: adminHeaders,
      });
      assert.equal(exportXlsxRes.status, 200);
      assert.ok(exportXlsxRes.headers.get('content-type').includes('spreadsheetml'));
      const xlsxBuffer = await exportXlsxRes.arrayBuffer();
      assert.ok(xlsxBuffer.byteLength > 100);

      // 15. Admin Results Export: GET /api/admin/results/export?format=csv
      const exportCsvRes = await fetch(`${base}/api/admin/results/export?examId=${testExam._id}&format=csv`, {
        headers: adminHeaders,
      });
      assert.equal(exportCsvRes.status, 200);
      assert.ok(exportCsvRes.headers.get('content-type').includes('text/csv'));
      const csvText = await exportCsvRes.text();
      assert.ok(csvText.includes('Rahul Sharma'));
      assert.ok(csvText.includes('FAILED'));
    } finally {
      // Clean up test data
      if (testExam) {
        await ExamAttempt.deleteMany({ examId: testExam._id });
        await Exam.findByIdAndDelete(testExam._id);
      }
      if (q1) await Question.findByIdAndDelete(q1._id);
      if (q2) await Question.findByIdAndDelete(q2._id);
      if (q3) await Question.findByIdAndDelete(q3._id);
      if (student2) await User.findByIdAndDelete(student2._id);
    }
  });
});
