import XLSX from 'xlsx';
import Exam from '../models/Exam.js';
import ExamAttempt from '../models/ExamAttempt.js';
import Question from '../models/Question.js';
import User from '../models/User.js';
import { isDbConnected } from '../config/db.js';

// 1. GET /api/admin/results
// Returns exam-wise attempts, aggregate analytics, and exam filter options
export async function getAdminResults(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { examId, search, status } = req.query;

    // Filter criteria: submitted/evaluated attempts
    const filter = { status: { $in: ['submitted', 'evaluated'] } };
    if (examId && examId.trim() && examId !== 'all') {
      filter.examId = examId.trim();
    }

    // Retrieve attempts with populated student and exam info
    const attempts = await ExamAttempt.find(filter)
      .populate('studentId', 'name email rollNumber branch department')
      .populate('examId', 'title subject totalMarks passingMarks durationMinutes course branch semester')
      .sort({ submittedAt: -1, createdAt: -1 });

    // In-memory filtering for student search & pass/fail status
    let filteredAttempts = attempts.filter((att) => Boolean(att.studentId && att.examId));

    if (status && status !== 'all') {
      if (status === 'passed') {
        filteredAttempts = filteredAttempts.filter((att) => att.isPassed === true);
      } else if (status === 'failed') {
        filteredAttempts = filteredAttempts.filter((att) => att.isPassed === false);
      }
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filteredAttempts = filteredAttempts.filter((att) => {
        const name = att.studentId?.name?.toLowerCase() || '';
        const roll = att.studentId?.rollNumber?.toLowerCase() || '';
        const email = att.studentId?.email?.toLowerCase() || '';
        const examTitle = att.examId?.title?.toLowerCase() || '';
        return name.includes(q) || roll.includes(q) || email.includes(q) || examTitle.includes(q);
      });
    }

    // Aggregate Analytics Calculation
    const totalAttempts = filteredAttempts.length;
    let totalScoreSum = 0;
    let percentageSum = 0;
    let totalPassed = 0;
    let totalFailed = 0;
    let highestMarks = 0;
    let lowestMarks = totalAttempts > 0 ? (filteredAttempts[0].totalScore ?? 0) : 0;

    for (const att of filteredAttempts) {
      const score = att.totalScore ?? 0;
      totalScoreSum += score;
      percentageSum += (att.percentage ?? 0);
      if (att.isPassed) {
        totalPassed++;
      } else {
        totalFailed++;
      }
      if (score > highestMarks) highestMarks = score;
      if (score < lowestMarks) lowestMarks = score;
    }

    const averageMarks = totalAttempts > 0 ? Number((totalScoreSum / totalAttempts).toFixed(2)) : 0;
    const averagePercentage = totalAttempts > 0 ? Number((percentageSum / totalAttempts).toFixed(2)) : 0;
    const passPercentage = totalAttempts > 0 ? Number(((totalPassed / totalAttempts) * 100).toFixed(2)) : 0;

    // Fetch list of available exams for filter dropdown
    const exams = await Exam.find({}, '_id title subject course branch semester totalMarks passingMarks isPublished')
      .sort({ createdAt: -1 });

    const results = filteredAttempts.map((att) => ({
      attemptId: att._id,
      examId: att.examId?._id,
      examTitle: att.examId?.title,
      subject: att.examId?.subject,
      studentId: att.studentId?._id,
      studentName: att.studentId?.name,
      studentRollNumber: att.studentId?.rollNumber || 'N/A',
      studentEmail: att.studentId?.email,
      studentBranch: att.studentId?.branch || 'N/A',
      totalScore: att.totalScore,
      maxMarks: att.maxMarks || att.examId?.totalMarks,
      passingMarks: att.passingMarks || att.examId?.passingMarks,
      percentage: att.percentage,
      isPassed: att.isPassed,
      totalQuestions: att.totalQuestions,
      answeredCount: att.answeredCount,
      unansweredCount: att.unansweredCount,
      correctCount: att.correctCount,
      incorrectCount: att.incorrectCount,
      submittedAt: att.submittedAt,
      submissionReason: att.submissionReason,
      violationCount: att.violationLogs ? att.violationLogs.length : 0,
    }));

    return res.json({
      analytics: {
        totalAttempts,
        totalPassed,
        totalFailed,
        passPercentage,
        averageMarks,
        averagePercentage,
        highestMarks,
        lowestMarks,
      },
      results,
      exams,
    });
  } catch (error) {
    next(error);
  }
}

// 2. GET /api/admin/results/:attemptId/detail
// Returns student submission details & full question-by-question breakdown for admin inspection
export async function getAdminExamResultDetail(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { attemptId } = req.params;

    const attempt = await ExamAttempt.findById(attemptId)
      .populate('studentId', 'name email rollNumber branch department')
      .populate('examId', 'title subject course branch semester durationMinutes totalMarks passingMarks');

    if (!attempt) {
      return res.status(404).json({ message: 'Attempt record not found.' });
    }

    // Populate question review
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
        maxMarks: attempt.maxMarks || attempt.examId?.totalMarks,
        passingMarks: attempt.passingMarks || attempt.examId?.passingMarks,
        percentage: attempt.percentage,
        isPassed: attempt.isPassed,
        totalQuestions: attempt.totalQuestions || questionReviews.length,
        answeredCount: attempt.answeredCount,
        unansweredCount: attempt.unansweredCount,
        correctCount: attempt.correctCount,
        incorrectCount: attempt.incorrectCount,
        violationLogs: attempt.violationLogs || [],
      },
      student: attempt.studentId,
      exam: attempt.examId,
      questions: questionReviews,
    });
  } catch (error) {
    next(error);
  }
}

// 3. GET /api/admin/results/export
// Exports exam results to Excel (.xlsx) or CSV
export async function exportAdminResults(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ message: 'Database connection unavailable.' });
    }

    const { examId, format = 'xlsx' } = req.query;

    const filter = { status: { $in: ['submitted', 'evaluated'] } };
    if (examId && examId.trim() && examId !== 'all') {
      filter.examId = examId.trim();
    }

    const attempts = await ExamAttempt.find(filter)
      .populate('studentId', 'name email rollNumber branch department')
      .populate('examId', 'title subject totalMarks passingMarks')
      .sort({ submittedAt: -1, createdAt: -1 });

    const rows = attempts
      .filter((att) => Boolean(att.studentId && att.examId))
      .map((att, idx) => ({
        'Sr No': idx + 1,
        'Student Name': att.studentId?.name || 'N/A',
        'Roll Number': att.studentId?.rollNumber || 'N/A',
        'Email': att.studentId?.email || 'N/A',
        'Branch': att.studentId?.branch || 'N/A',
        'Exam Title': att.examId?.title || 'N/A',
        'Subject': att.examId?.subject || 'N/A',
        'Marks Obtained': att.totalScore ?? 0,
        'Maximum Marks': att.maxMarks || att.examId?.totalMarks || 0,
        'Percentage (%)': att.percentage ?? 0,
        'Result Status': att.isPassed ? 'PASSED' : 'FAILED',
        'Total Questions': att.totalQuestions ?? 0,
        'Questions Attempted': att.answeredCount ?? 0,
        'Correct Answers': att.correctCount ?? 0,
        'Incorrect Answers': att.incorrectCount ?? 0,
        'Unanswered Questions': att.unansweredCount ?? 0,
        'Proctoring Violations': att.violationLogs ? att.violationLogs.length : 0,
        'Submitted At': att.submittedAt ? new Date(att.submittedAt).toLocaleString() : 'N/A',
        'Submission Mode': att.submissionReason === 'auto_timeout' ? 'Auto-Timeout' : 'Manual',
      }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Exam Results');

    const fileType = format.toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const buffer = XLSX.write(wb, {
      type: 'buffer',
      bookType: fileType,
    });

    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `exam_results_${timestamp}.${fileType}`;

    if (fileType === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    } else {
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    }

    return res.send(buffer);
  } catch (error) {
    next(error);
  }
}
