import { Router } from 'express';
import { getAdminStats, getStudents, updateStudentStatus } from '../controllers/admin.controller.js';
import {
  getQuestions,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  importQuestions,
} from '../controllers/question.controller.js';
import {
  getAdminExams,
  getAdminExamById,
  createExam,
  updateExam,
  publishExam,
  cancelExam,
  deleteExam,
} from '../controllers/exam.controller.js';
import {
  getAdminResults,
  getAdminExamResultDetail,
  exportAdminResults,
} from '../controllers/adminResults.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

// Protect all admin endpoints with authentication and admin role enforcement
router.use(authenticate, requireRole('admin'));

// 1. Dashboard & Student Management
router.get('/stats', getAdminStats);
router.get('/students', getStudents);
router.patch('/students/:id/status', updateStudentStatus);

// 2. Question Bank
router.get('/questions', getQuestions);
router.post('/questions', createQuestion);
router.post('/questions/import', importQuestions);
router.get('/questions/:id', getQuestionById);
router.put('/questions/:id', updateQuestion);
router.delete('/questions/:id', deleteQuestion);

// 3. Exam Management
router.get('/exams', getAdminExams);
router.post('/exams', createExam);
router.get('/exams/:id', getAdminExamById);
router.put('/exams/:id', updateExam);
router.patch('/exams/:id/publish', publishExam);
router.patch('/exams/:id/cancel', cancelExam);
router.delete('/exams/:id', deleteExam);

// 4. Results & Analytics
router.get('/results', getAdminResults);
router.get('/results/export', exportAdminResults);
router.get('/results/:attemptId/detail', getAdminExamResultDetail);

export default router;
