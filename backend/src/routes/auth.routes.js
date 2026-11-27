import { Router } from 'express';
import {
  register,
  login,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getMe,
  getStudentProfile,
} from '../controllers/auth.controller.js';
import { authenticate, requireApprovedStudent, requireRole } from '../middleware/auth.js';
import { authLimiter, resendLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public auth endpoints
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/verify-email', verifyEmail);
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendLimiter, resendVerification);
router.post('/forgot-password', resendLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);

// Authenticated session checks
router.get('/me', authenticate, getMe);
router.get('/student-profile', authenticate, requireRole('student'), getStudentProfile);

// Verification & Approval check for exam access
router.get('/check-exam-access', authenticate, requireApprovedStudent, (req, res) => {
  res.json({
    eligible: true,
    message: 'Your account is verified and approved. You are eligible to access examinations.',
    student: {
      name: req.user.name,
      studentId: req.user.studentId,
      course: req.user.course,
      branch: req.user.branch,
      semester: req.user.semester,
    },
  });
});

export default router;
