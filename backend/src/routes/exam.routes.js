import { Router } from 'express';
import { getStudentPublishedExams } from '../controllers/exam.controller.js';
import {
  getExamInstructions,
  startExamAttempt,
  saveExamAnswer,
  logProctoringActivity,
  submitExamAttempt,
  getActiveAttempt,
  getStudentExamResult,
  getStudentResultHistory,
} from '../controllers/examEngine.controller.js';
import { authenticate, requireApprovedStudent } from '../middleware/auth.js';

const router = Router();

// All student examination routes require valid authentication and approved student status
router.use(authenticate, requireApprovedStudent);

// 1. List published examinations for student
router.get('/published', getStudentPublishedExams);

// 2. Student Result History (Must precede /:id routes)
router.get('/my-results', getStudentResultHistory);

// 3. Exam Instructions & start validation
router.get('/:id/instructions', getExamInstructions);

// 4. Start or resume examination attempt
router.post('/:id/start', startExamAttempt);

// 5. Save question answer / mark for review
router.post('/:id/answer', saveExamAnswer);

// 6. Log proctoring security activity (tab switch, fullscreen exit, window blur)
router.post('/:id/activity-log', logProctoringActivity);

// 7. Final examination submission (manual or auto-timeout)
router.post('/:id/submit', submitExamAttempt);

// 8. Recover active attempt after page refresh
router.get('/:id/attempt', getActiveAttempt);

// 9. Student Result & solutions breakdown for submitted exam
router.get('/:id/result', getStudentExamResult);

export default router;
