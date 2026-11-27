import Exam from '../models/Exam.js';
import Question from '../models/Question.js';
import ExamAttempt from '../models/ExamAttempt.js';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import { isDbConnected } from '../config/db.js';

// Helper: Fisher-Yates array shuffle for randomized questions
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Helper: Auto-evaluate and submit an attempt server-side
export async function autoEvaluateAndSubmit(attempt, exam, reason = 'auto_timeout') {
  if (attempt.status !== 'in_progress') {
    return attempt;
  }

  // Populate questions for grading
  const questionIds = attempt.questionOrder && attempt.questionOrder.length > 0
    ? attempt.questionOrder
    : exam.questions;

  const realQuestions = await Question.find({ _id: { $in: questionIds } });
  const questionMap = new Map(realQuestions.map((q) => [String(q._id), q]));

  let rawScore = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let answeredCount = 0;
  const gradedAnswers = [];

  for (const qId of questionIds) {
    const question = questionMap.get(String(qId));
    if (!question) continue;

    const existingAns = attempt.answers.find(
      (a) => String(a.questionId) === String(qId)
    );

    const selectedOption = existingAns?.selectedOptionIndex;
    const marked = Boolean(existingAns?.markedForReview);

    let isCorrect = false;
    let marksObtained = 0;

    if (selectedOption !== null && selectedOption !== undefined && selectedOption >= 0) {
      answeredCount++;
      if (selectedOption === question.correctOptionIndex) {
        isCorrect = true;
        marksObtained = question.marks || 1;
        correctCount++;
      } else {
        isCorrect = false;
        marksObtained = question.negativeMarks ? -Math.abs(question.negativeMarks) : 0;
        incorrectCount++;
      }
    }

    rawScore += marksObtained;
    gradedAnswers.push({
      questionId: question._id,
      selectedOptionIndex: selectedOption !== null && selectedOption !== undefined && selectedOption >= 0 ? selectedOption : null,
      markedForReview: marked,
      isCorrect,
      marksObtained,
      updatedAt: existingAns?.updatedAt || new Date(),
    });
  }

  const totalQuestions = questionIds.length;
  const unansweredCount = Math.max(0, totalQuestions - answeredCount);
  const totalScore = Math.max(0, Number(rawScore.toFixed(2)));
  const maxMarks = exam.totalMarks || realQuestions.reduce((sum, q) => sum + (q.marks || 1), 0) || 1;
  const passingMarks = exam.passingMarks !== undefined && exam.passingMarks !== null ? exam.passingMarks : Math.ceil(maxMarks * 0.4);
  const percentage = maxMarks > 0 ? Number(((totalScore / maxMarks) * 100).toFixed(2)) : 0;
  const isPassed = totalScore >= passingMarks;

  attempt.answers = gradedAnswers;
  attempt.totalScore = totalScore;
  attempt.maxMarks = maxMarks;
  attempt.passingMarks = passingMarks;
  attempt.percentage = percentage;
  attempt.isPassed = isPassed;
  attempt.totalQuestions = totalQuestions;
  attempt.answeredCount = answeredCount;
  attempt.unansweredCount = unansweredCount;
  attempt.correctCount = correctCount;
  attempt.incorrectCount = incorrectCount;
  attempt.isEvaluated = true;
  attempt.status = 'submitted';
  attempt.submittedAt = new Date();
  attempt.submissionReason = reason;

  await attempt.save();

  // Log activity
  await ActivityLog.create({
    userId: attempt.studentId,
    role: 'student',
    action: reason === 'auto_timeout' ? 'exam_auto_submitted_timeout' : 'exam_submitted',
    details: {
      examId: exam._id,
      attemptId: attempt._id,
      score: attempt.totalScore,
      percentage: attempt.percentage,
      isPassed: attempt.isPassed,
      reason,
    },
  });

  return attempt;
}

// 1. GET /api/exams/:id/instructions
// Returns instructions & verifies student eligibility prior to exam start
export async function getExamInstructions(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const studentId = req.user?.id;

    const student = await User.findById(studentId);
    if (!student || !student.isVerified || student.accountStatus !== 'approved') {
      return res.status(403).json({
        message: 'Account must be verified and approved by administration to access exams.',
        code: 'ACCESS_DENIED',
      });
    }

    const exam = await Exam.findById(id);
    if (!exam || !exam.isPublished) {
      return res.status(404).json({ message: 'Exam not found or has not been published.' });
    }

    const now = new Date();
    const isWindowOpen = exam.startTime && new Date(exam.startTime) <= now;
    const isWindowClosed = exam.endTime && new Date(exam.endTime) <= now;

    // Check branch eligibility if exam has a branch constraint
    if (exam.branch && exam.branch.trim() && student.branch && student.branch.trim()) {
      const examBranchClean = exam.branch.trim().toLowerCase();
      const studentBranchClean = student.branch.trim().toLowerCase();
      if (examBranchClean !== 'all' && !studentBranchClean.includes(examBranchClean) && !examBranchClean.includes(studentBranchClean)) {
        return res.status(403).json({
          message: `This examination is restricted to students of "${exam.branch}". Your registered branch is "${student.branch}".`,
          code: 'BRANCH_RESTRICTED',
        });
      }
    }

    // Check existing attempt
    const existingAttempt = await ExamAttempt.findOne({ examId: id, studentId });
    let attemptStatus = null;
    let attemptDetails = null;

    if (existingAttempt) {
      // Check if active attempt is expired
      if (existingAttempt.status === 'in_progress' && now >= new Date(existingAttempt.deadline)) {
        await autoEvaluateAndSubmit(existingAttempt, exam, 'auto_timeout');
      }

      attemptStatus = existingAttempt.status;
      attemptDetails = {
        attemptId: existingAttempt._id,
        startTime: existingAttempt.startTime,
        deadline: existingAttempt.deadline,
        submittedAt: existingAttempt.submittedAt,
        status: existingAttempt.status,
      };
    }

    return res.json({
      exam: {
        _id: exam._id,
        title: exam.title,
        subject: exam.subject,
        course: exam.course,
        branch: exam.branch,
        semester: exam.semester,
        durationMinutes: exam.durationMinutes,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
        questionCount: exam.questions?.length || 0,
        instructions: exam.instructions,
        startTime: exam.startTime,
        endTime: exam.endTime,
      },
      timing: {
        serverTime: now,
        isWindowOpen,
        isWindowClosed,
        windowOpensInSeconds: exam.startTime ? Math.max(0, Math.floor((new Date(exam.startTime) - now) / 1000)) : 0,
      },
      attempt: attemptDetails,
    });
  } catch (error) {
    next(error);
  }
}

// 2. POST /api/exams/:id/start
// Starts a new attempt or resumes an active in-progress attempt
export async function startExamAttempt(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const studentId = req.user?.id;

    const student = await User.findById(studentId);
    if (!student || !student.isVerified || student.accountStatus !== 'approved') {
      return res.status(403).json({
        message: 'Account must be verified and approved by administration to start exams.',
        code: 'ACCESS_DENIED',
      });
    }

    const exam = await Exam.findById(id);
    if (!exam || !exam.isPublished) {
      return res.status(404).json({ message: 'Exam not found or has not been published.' });
    }

    const now = new Date();

    // Enforce scheduled window
    if (exam.startTime && new Date(exam.startTime) > now) {
      return res.status(400).json({
        message: `Examination has not started yet. Scheduled to begin at ${new Date(exam.startTime).toLocaleString()}.`,
        code: 'EXAM_NOT_STARTED',
      });
    }

    if (exam.endTime && new Date(exam.endTime) <= now) {
      return res.status(400).json({
        message: 'The examination window has closed. New attempts cannot be initiated.',
        code: 'EXAM_WINDOW_CLOSED',
      });
    }

    // Branch eligibility check
    if (exam.branch && exam.branch.trim() && student.branch && student.branch.trim()) {
      const examBranchClean = exam.branch.trim().toLowerCase();
      const studentBranchClean = student.branch.trim().toLowerCase();
      if (examBranchClean !== 'all' && !studentBranchClean.includes(examBranchClean) && !examBranchClean.includes(studentBranchClean)) {
        return res.status(403).json({
          message: `This examination is restricted to "${exam.branch}".`,
          code: 'BRANCH_RESTRICTED',
        });
      }
    }

    // Check existing attempt
    let attempt = await ExamAttempt.findOne({ examId: id, studentId });

    if (attempt) {
      if (attempt.status === 'submitted' || attempt.status === 'evaluated') {
        return res.status(400).json({
          message: 'You have already submitted this examination. Multiple attempts are not permitted.',
          code: 'ALREADY_SUBMITTED',
          submittedAt: attempt.submittedAt,
        });
      }

      // If in progress, check server deadline
      if (now >= new Date(attempt.deadline)) {
        await autoEvaluateAndSubmit(attempt, exam, 'auto_timeout');
        return res.status(400).json({
          message: 'Your examination deadline has expired. Your attempt has been automatically submitted.',
          code: 'DEADLINE_EXPIRED',
          submittedAt: attempt.submittedAt,
        });
      }
    } else {
      // Create new attempt
      if (!exam.questions || exam.questions.length === 0) {
        return res.status(400).json({ message: 'Exam contains no questions.' });
      }

      // Calculate server deadline: min(now + duration, exam.endTime)
      const durationMillis = (exam.durationMinutes || 60) * 60 * 1000;
      const maxAllowedDeadline = new Date(now.getTime() + durationMillis);
      const examEnd = new Date(exam.endTime);
      const calculatedDeadline = examEnd < maxAllowedDeadline ? examEnd : maxAllowedDeadline;

      // Handle randomized question order
      let finalQuestionOrder = [...exam.questions];
      if (exam.randomizeQuestions !== false) {
        finalQuestionOrder = shuffleArray(finalQuestionOrder);
      }

      attempt = await ExamAttempt.create({
        examId: exam._id,
        studentId,
        startTime: now,
        deadline: calculatedDeadline,
        questionOrder: finalQuestionOrder,
        answers: [],
        status: 'in_progress',
      });

      // Log activity
      await ActivityLog.create({
        userId: studentId,
        role: 'student',
        action: 'exam_started',
        details: {
          examId: exam._id,
          attemptId: attempt._id,
          deadline: calculatedDeadline,
        },
      });
    }

    // Fetch questions in the established attempt order
    // SECURITY: Exclude correctOptionIndex and explanation!
    const questions = await Question.find(
      { _id: { $in: attempt.questionOrder } },
      {
        questionText: 1,
        options: 1,
        marks: 1,
        negativeMarks: 1,
        subject: 1,
        unit: 1,
        difficulty: 1,
      }
    );

    // Map questions strictly to the attempt's sequence
    const questionMap = new Map(questions.map((q) => [String(q._id), q]));
    const orderedQuestions = attempt.questionOrder
      .map((qId) => questionMap.get(String(qId)))
      .filter(Boolean);

    // Build saved answers map for recovery
    const savedAnswers = (attempt.answers || []).map((ans) => ({
      questionId: ans.questionId,
      selectedOptionIndex: ans.selectedOptionIndex,
      markedForReview: Boolean(ans.markedForReview),
    }));

    const remainingSeconds = Math.max(
      0,
      Math.floor((new Date(attempt.deadline).getTime() - Date.now()) / 1000)
    );

    return res.json({
      attemptId: attempt._id,
      deadline: attempt.deadline,
      serverTime: new Date(),
      remainingSeconds,
      exam: {
        _id: exam._id,
        title: exam.title,
        subject: exam.subject,
        durationMinutes: exam.durationMinutes,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
        instructions: exam.instructions,
      },
      questions: orderedQuestions,
      savedAnswers,
      violationCount: attempt.violationLogs ? attempt.violationLogs.length : 0,
    });
  } catch (error) {
    next(error);
  }
}

// 3. POST /api/exams/:id/answer
// Saves student answer response or marks for review
export async function saveExamAnswer(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const studentId = req.user?.id;
    const { questionId, selectedOptionIndex, markedForReview } = req.body;

    if (!questionId) {
      return res.status(400).json({ message: 'Question ID is required.' });
    }

    const attempt = await ExamAttempt.findOne({ examId: id, studentId });
    if (!attempt) {
      return res.status(404).json({ message: 'Active examination attempt not found.' });
    }

    if (attempt.status !== 'in_progress') {
      return res.status(400).json({
        message: 'Cannot update answers for an already submitted examination.',
        code: 'ATTEMPT_CLOSED',
      });
    }

    // Check server deadline
    const now = new Date();
    if (now >= new Date(attempt.deadline)) {
      const exam = await Exam.findById(id);
      await autoEvaluateAndSubmit(attempt, exam, 'auto_timeout');
      return res.status(400).json({
        message: 'Examination deadline has expired. Attempt has been auto-submitted.',
        code: 'DEADLINE_EXPIRED',
      });
    }

    // Update or insert answer entry
    const existingIndex = attempt.answers.findIndex(
      (a) => String(a.questionId) === String(questionId)
    );

    const safeOption =
      selectedOptionIndex === null || selectedOptionIndex === undefined
        ? null
        : parseInt(selectedOptionIndex, 10);

    const isMarked = Boolean(markedForReview);

    if (existingIndex !== -1) {
      attempt.answers[existingIndex].selectedOptionIndex = safeOption;
      attempt.answers[existingIndex].markedForReview = isMarked;
      attempt.answers[existingIndex].updatedAt = now;
    } else {
      attempt.answers.push({
        questionId,
        selectedOptionIndex: safeOption,
        markedForReview: isMarked,
        updatedAt: now,
      });
    }

    await attempt.save();

    return res.json({
      success: true,
      answer: {
        questionId,
        selectedOptionIndex: safeOption,
        markedForReview: isMarked,
      },
    });
  } catch (error) {
    next(error);
  }
}

// 4. POST /api/exams/:id/activity-log
// Records proctoring activity event (tab switches, fullscreen exits, window blur)
export async function logProctoringActivity(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const studentId = req.user?.id;
    const { type, details = '' } = req.body;

    const allowedTypes = [
      'tab_switch',
      'fullscreen_exit',
      'window_blur',
      'mouse_exit',
      'devtools_open',
    ];

    if (!type || !allowedTypes.includes(type)) {
      return res.status(400).json({ message: 'Invalid violation type.' });
    }

    const attempt = await ExamAttempt.findOne({ examId: id, studentId });
    if (!attempt) {
      return res.status(404).json({ message: 'Attempt not found.' });
    }

    if (attempt.status === 'in_progress') {
      attempt.violationLogs.push({
        type,
        timestamp: new Date(),
        details: String(details || '').slice(0, 200),
      });
      await attempt.save();
    }

    // Save to global audit log
    await ActivityLog.create({
      userId: studentId,
      role: 'student',
      action: `proctor_${type}`,
      details: {
        examId: id,
        attemptId: attempt._id,
        details,
      },
    });

    return res.json({
      success: true,
      totalViolations: attempt.violationLogs.length,
    });
  } catch (error) {
    next(error);
  }
}

// 5. POST /api/exams/:id/submit
// Submits and evaluates the student's attempt server-side
export async function submitExamAttempt(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const studentId = req.user?.id;
    const { reason = 'manual' } = req.body;

    const attempt = await ExamAttempt.findOne({ examId: id, studentId });
    if (!attempt) {
      return res.status(404).json({ message: 'Examination attempt not found.' });
    }

    if (attempt.status !== 'in_progress') {
      return res.status(400).json({
        message: 'This examination has already been submitted.',
        code: 'ALREADY_SUBMITTED',
        score: attempt.totalScore,
        totalMarks: attempt.maxMarks,
        passingMarks: attempt.passingMarks,
        percentage: attempt.percentage,
        isPassed: attempt.isPassed,
        submittedAt: attempt.submittedAt,
      });
    }

    const exam = await Exam.findById(id);
    if (!exam) {
      return res.status(404).json({ message: 'Associated examination not found.' });
    }

    // Evaluate answers securely on server
    const evaluatedAttempt = await autoEvaluateAndSubmit(attempt, exam, reason);

    return res.json({
      message: 'Examination submitted successfully.',
      result: {
        score: evaluatedAttempt.totalScore,
        totalMarks: evaluatedAttempt.maxMarks,
        passingMarks: evaluatedAttempt.passingMarks,
        percentage: evaluatedAttempt.percentage,
        isPassed: evaluatedAttempt.isPassed,
        totalQuestions: evaluatedAttempt.totalQuestions,
        answeredCount: evaluatedAttempt.answeredCount,
        unansweredCount: evaluatedAttempt.unansweredCount,
        correctCount: evaluatedAttempt.correctCount,
        incorrectCount: evaluatedAttempt.incorrectCount,
        submittedAt: evaluatedAttempt.submittedAt,
        submissionReason: evaluatedAttempt.submissionReason,
      },
    });
  } catch (error) {
    next(error);
  }
}

// 6. GET /api/exams/:id/attempt
// Recovers active in-progress attempt state after page refresh
export async function getActiveAttempt(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const studentId = req.user?.id;

    const attempt = await ExamAttempt.findOne({ examId: id, studentId });
    if (!attempt) {
      return res.status(404).json({ message: 'No attempt found for this examination.' });
    }

    const exam = await Exam.findById(id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    const now = new Date();

    // Check server deadline
    if (attempt.status === 'in_progress' && now >= new Date(attempt.deadline)) {
      await autoEvaluateAndSubmit(attempt, exam, 'auto_timeout');
    }

    if (attempt.status !== 'in_progress') {
      return res.json({
        status: attempt.status,
        submittedAt: attempt.submittedAt,
        score: attempt.totalScore,
        totalMarks: attempt.maxMarks || exam.totalMarks,
        passingMarks: attempt.passingMarks || exam.passingMarks,
        percentage: attempt.percentage,
        isPassed: attempt.isPassed,
        totalQuestions: attempt.totalQuestions,
        answeredCount: attempt.answeredCount,
        correctCount: attempt.correctCount,
      });
    }

    // Fetch questions in attempt's sequence (WITHOUT correctOptionIndex)
    const questions = await Question.find(
      { _id: { $in: attempt.questionOrder } },
      {
        questionText: 1,
        options: 1,
        marks: 1,
        negativeMarks: 1,
        subject: 1,
        unit: 1,
        difficulty: 1,
      }
    );

    const questionMap = new Map(questions.map((q) => [String(q._id), q]));
    const orderedQuestions = attempt.questionOrder
      .map((qId) => questionMap.get(String(qId)))
      .filter(Boolean);

    const savedAnswers = (attempt.answers || []).map((ans) => ({
      questionId: ans.questionId,
      selectedOptionIndex: ans.selectedOptionIndex,
      markedForReview: Boolean(ans.markedForReview),
    }));

    const remainingSeconds = Math.max(
      0,
      Math.floor((new Date(attempt.deadline).getTime() - Date.now()) / 1000)
    );

    return res.json({
      status: 'in_progress',
      attemptId: attempt._id,
      deadline: attempt.deadline,
      serverTime: new Date(),
      remainingSeconds,
      exam: {
        _id: exam._id,
        title: exam.title,
        subject: exam.subject,
        durationMinutes: exam.durationMinutes,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
      },
      questions: orderedQuestions,
      savedAnswers,
      violationCount: attempt.violationLogs ? attempt.violationLogs.length : 0,
    });
  } catch (error) {
    next(error);
  }
}

// 7. GET /api/exams/:id/result
// Returns evaluated examination result & question review for the authenticated student only
export async function getStudentExamResult(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const studentId = req.user?.id;

    const attempt = await ExamAttempt.findOne({ examId: id, studentId });
    if (!attempt) {
      return res.status(404).json({ message: 'No attempt record found for this examination.' });
    }

    const exam = await Exam.findById(id);
    if (!exam) {
      return res.status(404).json({ message: 'Associated examination not found.' });
    }

    // If attempt is still in progress, check if server deadline expired
    const now = new Date();
    if (attempt.status === 'in_progress') {
      if (now >= new Date(attempt.deadline)) {
        await autoEvaluateAndSubmit(attempt, exam, 'auto_timeout');
      } else {
        return res.status(400).json({
          message: 'Examination is currently in progress. Result will be accessible after submission.',
          code: 'EXAM_IN_PROGRESS',
          status: 'in_progress',
        });
      }
    }

    // Populate question breakdown for review (ONLY after submission!)
    const questionIds = attempt.questionOrder && attempt.questionOrder.length > 0
      ? attempt.questionOrder
      : (attempt.answers || []).map((a) => a.questionId);

    const questions = await Question.find({ _id: { $in: questionIds } });
    const questionMap = new Map(questions.map((q) => [String(q._id), q]));

    const questionReviews = questionIds.map((qId, idx) => {
      const q = questionMap.get(String(qId));
      if (!q) return null;
      const ans = attempt.answers.find((a) => String(a.questionId) === String(qId));
      const selectedIdx = (ans?.selectedOptionIndex !== null && ans?.selectedOptionIndex !== undefined && ans?.selectedOptionIndex >= 0)
        ? ans.selectedOptionIndex
        : null;

      return {
        questionNumber: idx + 1,
        questionId: q._id,
        questionText: q.questionText,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex,
        selectedOptionIndex: selectedIdx,
        isAnswered: selectedIdx !== null,
        isCorrect: Boolean(ans?.isCorrect),
        marks: q.marks || 1,
        negativeMarks: q.negativeMarks || 0,
        marksObtained: ans ? ans.marksObtained : 0,
        explanation: q.explanation || '',
      };
    }).filter(Boolean);

    return res.json({
      attempt: {
        id: attempt._id,
        status: attempt.status,
        submittedAt: attempt.submittedAt,
        submissionReason: attempt.submissionReason,
        totalScore: attempt.totalScore,
        maxMarks: attempt.maxMarks || exam.totalMarks,
        passingMarks: attempt.passingMarks || exam.passingMarks,
        percentage: attempt.percentage,
        isPassed: attempt.isPassed,
        totalQuestions: attempt.totalQuestions || questionReviews.length,
        answeredCount: attempt.answeredCount,
        unansweredCount: attempt.unansweredCount,
        correctCount: attempt.correctCount,
        incorrectCount: attempt.incorrectCount,
      },
      exam: {
        _id: exam._id,
        title: exam.title,
        subject: exam.subject,
        course: exam.course,
        branch: exam.branch,
        semester: exam.semester,
        durationMinutes: exam.durationMinutes,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
      },
      questions: questionReviews,
    });
  } catch (error) {
    next(error);
  }
}

// 8. GET /api/exams/my-results
// Returns list of completed exams for the authenticated student (Result History)
export async function getStudentResultHistory(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const studentId = req.user?.id;

    // Retrieve all student attempts
    const attempts = await ExamAttempt.find({ studentId })
      .populate('examId', 'title subject course branch semester durationMinutes totalMarks passingMarks')
      .sort({ submittedAt: -1, createdAt: -1 });

    const now = new Date();
    const evaluatedResults = [];

    for (const att of attempts) {
      if (!att.examId) continue;

      // Auto-submit if expired and still in_progress
      if (att.status === 'in_progress' && now >= new Date(att.deadline)) {
        await autoEvaluateAndSubmit(att, att.examId, 'auto_timeout');
      }

      if (att.status !== 'in_progress') {
        evaluatedResults.push({
          attemptId: att._id,
          examId: att.examId._id,
          examTitle: att.examId.title,
          subject: att.examId.subject,
          course: att.examId.course,
          branch: att.examId.branch,
          semester: att.examId.semester,
          durationMinutes: att.examId.durationMinutes,
          status: att.status,
          submittedAt: att.submittedAt,
          submissionReason: att.submissionReason,
          totalScore: att.totalScore,
          maxMarks: att.maxMarks || att.examId.totalMarks,
          passingMarks: att.passingMarks || att.examId.passingMarks,
          percentage: att.percentage,
          isPassed: att.isPassed,
          totalQuestions: att.totalQuestions,
          answeredCount: att.answeredCount,
          unansweredCount: att.unansweredCount,
          correctCount: att.correctCount,
          incorrectCount: att.incorrectCount,
        });
      }
    }

    return res.json({ results: evaluatedResults });
  } catch (error) {
    next(error);
  }
}
