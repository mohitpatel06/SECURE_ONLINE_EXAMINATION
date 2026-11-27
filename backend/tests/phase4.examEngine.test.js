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

test('Phase 4: Examination Engine Lifecycle, Security & Deadline Enforcement', async () => {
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

    let q1 = null;
    let q2 = null;
    let testExam = null;

    try {
      // 3. Create 2 test questions
      q1 = await Question.create({
        questionText: 'Phase 4 Test Question 1: What does HTTP status 200 signify?',
        options: ['Created', 'OK', 'Bad Request', 'Unauthorized'],
        correctOptionIndex: 1, // 'OK'
        subject: 'Web Technologies',
        difficulty: 'easy',
        marks: 2,
        negativeMarks: 0.5,
        explanation: '200 OK means standard successful HTTP request.',
      });

      q2 = await Question.create({
        questionText: 'Phase 4 Test Question 2: Which data structure uses FIFO order?',
        options: ['Stack', 'Queue', 'Tree', 'Graph'],
        correctOptionIndex: 1, // 'Queue'
        subject: 'Web Technologies',
        difficulty: 'easy',
        marks: 3,
        negativeMarks: 1,
        explanation: 'Queue is First In First Out.',
      });

      // 4. Create an active live exam (startTime = 5 mins ago, endTime = 2 hours from now)
      const now = new Date();
      const startTime = new Date(now.getTime() - 5 * 60 * 1000).toISOString();
      const endTime = new Date(now.getTime() + 120 * 60 * 1000).toISOString();

      testExam = await Exam.create({
        title: 'Phase 4 Live Practical Examination',
        subject: 'Web Technologies',
        course: 'B.Tech',
        branch: 'Computer Science & Engineering',
        instructions: 'Proctored live examination. Answer all questions.',
        durationMinutes: 45,
        questions: [q1._id, q2._id],
        totalMarks: 5,
        passingMarks: 2,
        startTime,
        endTime,
        isPublished: true,
        status: 'ongoing',
        randomizeQuestions: true,
      });

      const examId = String(testExam._id);

      // Clean up any previous attempt for this test exam
      await ExamAttempt.deleteMany({ examId: testExam._id });

      // 5. Test GET /api/exams/:id/instructions
      const instructionsRes = await fetch(`${base}/api/exams/${examId}/instructions`, {
        headers: studentHeaders,
      });
      assert.equal(instructionsRes.status, 200);
      const instructionsData = await instructionsRes.json();
      assert.equal(instructionsData.exam.title, 'Phase 4 Live Practical Examination');
      assert.equal(instructionsData.timing.isWindowOpen, true);
      assert.equal(instructionsData.timing.isWindowClosed, false);

      // 6. Test POST /api/exams/:id/start -> Start Exam Flow
      const startRes = await fetch(`${base}/api/exams/${examId}/start`, {
        method: 'POST',
        headers: studentHeaders,
      });
      assert.equal(startRes.status, 200);
      const startData = await startRes.json();
      assert.ok(startData.attemptId);
      assert.ok(startData.deadline);
      assert.ok(startData.remainingSeconds > 0);
      assert.equal(startData.questions.length, 2);

      // SECURITY CRITICAL CHECK: Correct answers and explanations must NOT be sent to student!
      for (const question of startData.questions) {
        assert.equal(question.correctOptionIndex, undefined, 'Correct option index MUST NOT be exposed!');
        assert.equal(question.explanation, undefined, 'Explanation MUST NOT be exposed before submission!');
      }

      // 7. Test POST /api/exams/:id/answer -> Save response for Question 1
      const q1Id = String(q1._id);
      const answer1Res = await fetch(`${base}/api/exams/${examId}/answer`, {
        method: 'POST',
        headers: studentHeaders,
        body: JSON.stringify({
          questionId: q1Id,
          selectedOptionIndex: 1, // Correct option: 'OK'
          markedForReview: false,
        }),
      });
      assert.equal(answer1Res.status, 200);
      const answer1Data = await answer1Res.json();
      assert.equal(answer1Data.answer.selectedOptionIndex, 1);

      // 8. Test Mark for Review on Question 2
      const q2Id = String(q2._id);
      const answer2Res = await fetch(`${base}/api/exams/${examId}/answer`, {
        method: 'POST',
        headers: studentHeaders,
        body: JSON.stringify({
          questionId: q2Id,
          selectedOptionIndex: 0, // Incorrect option: 'Stack'
          markedForReview: true,
        }),
      });
      assert.equal(answer2Res.status, 200);
      const answer2Data = await answer2Res.json();
      assert.equal(answer2Data.answer.markedForReview, true);

      // 9. Test Recovery after page refresh via GET /api/exams/:id/attempt
      const recoverRes = await fetch(`${base}/api/exams/${examId}/attempt`, {
        headers: studentHeaders,
      });
      assert.equal(recoverRes.status, 200);
      const recoverData = await recoverRes.json();
      assert.equal(recoverData.status, 'in_progress');
      assert.equal(recoverData.savedAnswers.length, 2);

      const recoveredQ1 = recoverData.savedAnswers.find((a) => String(a.questionId) === q1Id);
      assert.equal(recoveredQ1.selectedOptionIndex, 1);
      assert.equal(recoveredQ1.markedForReview, false);

      const recoveredQ2 = recoverData.savedAnswers.find((a) => String(a.questionId) === q2Id);
      assert.equal(recoveredQ2.selectedOptionIndex, 0);
      assert.equal(recoveredQ2.markedForReview, true);

      // 10. Test Security & Proctoring Activity Logging: POST /api/exams/:id/activity-log
      const logRes = await fetch(`${base}/api/exams/${examId}/activity-log`, {
        method: 'POST',
        headers: studentHeaders,
        body: JSON.stringify({
          type: 'tab_switch',
          details: 'Student switched to another browser tab.',
        }),
      });
      assert.equal(logRes.status, 200);
      const logData = await logRes.json();
      assert.ok(logData.totalViolations >= 1);

      // 11. Test Final Submission: POST /api/exams/:id/submit
      const submitRes = await fetch(`${base}/api/exams/${examId}/submit`, {
        method: 'POST',
        headers: studentHeaders,
        body: JSON.stringify({ reason: 'manual' }),
      });
      assert.equal(submitRes.status, 200);
      const submitData = await submitRes.json();

      // Q1 was correct (+2 marks). Q2 was incorrect (-1 mark negative). Total = 1 mark.
      assert.equal(submitData.result.score, 1);
      assert.equal(submitData.result.totalQuestions, 2);
      assert.equal(submitData.result.answeredCount, 2);
      assert.equal(submitData.result.correctCount, 1);
      assert.equal(submitData.result.isPassed, false); // 1 < passingMarks (2)

      // 12. Attempt Limit & Duplicate Submission Prevention:
      // Starting again should be strictly rejected
      const restartRes = await fetch(`${base}/api/exams/${examId}/start`, {
        method: 'POST',
        headers: studentHeaders,
      });
      assert.equal(restartRes.status, 400);
      const restartData = await restartRes.json();
      assert.equal(restartData.code, 'ALREADY_SUBMITTED');

      // Submitting again should be rejected
      const resubmitRes = await fetch(`${base}/api/exams/${examId}/submit`, {
        method: 'POST',
        headers: studentHeaders,
      });
      assert.equal(resubmitRes.status, 400);

      // Updating answers after submission should be rejected
      const postSubmitAnswerRes = await fetch(`${base}/api/exams/${examId}/answer`, {
        method: 'POST',
        headers: studentHeaders,
        body: JSON.stringify({ questionId: q1Id, selectedOptionIndex: 2 }),
      });
      assert.equal(postSubmitAnswerRes.status, 400);

      // 13. Test Server-side Deadline Enforcement & Auto-Timeout:
      // Simulate an attempt with an expired deadline
      await ExamAttempt.deleteMany({ examId: testExam._id });
      const expiredDeadline = new Date(Date.now() - 60 * 1000); // 1 minute in the past
      const timedOutAttempt = await ExamAttempt.create({
        examId: testExam._id,
        studentId: (await User.findOne({ email: 'rahul.sharma@gmail.com' }))._id,
        startTime: new Date(Date.now() - 46 * 60 * 1000),
        deadline: expiredDeadline,
        questionOrder: [q1._id, q2._id],
        answers: [{ questionId: q1._id, selectedOptionIndex: 1, markedForReview: false }],
        status: 'in_progress',
      });

      // Saving an answer on expired attempt triggers auto-evaluation and returns DEADLINE_EXPIRED
      const expiredAnswerRes = await fetch(`${base}/api/exams/${examId}/answer`, {
        method: 'POST',
        headers: studentHeaders,
        body: JSON.stringify({ questionId: q2._id, selectedOptionIndex: 1 }),
      });
      assert.equal(expiredAnswerRes.status, 400);
      const expiredAnswerData = await expiredAnswerRes.json();
      assert.equal(expiredAnswerData.code, 'DEADLINE_EXPIRED');

      // Verify that the attempt is now automatically marked as submitted in MongoDB
      const reloadedAttempt = await ExamAttempt.findById(timedOutAttempt._id);
      assert.equal(reloadedAttempt.status, 'submitted');
      assert.equal(reloadedAttempt.submissionReason, 'auto_timeout');
    } finally {
      // 14. Always clean up test data
      if (testExam) {
        await ExamAttempt.deleteMany({ examId: testExam._id });
        await Exam.findByIdAndDelete(testExam._id);
      }
      if (q1) await Question.findByIdAndDelete(q1._id);
      if (q2) await Question.findByIdAndDelete(q2._id);
    }
  });
});
