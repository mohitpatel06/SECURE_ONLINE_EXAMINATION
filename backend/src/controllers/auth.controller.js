import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { isDbConnected, connectDB } from '../config/db.js';
import { sendVerificationEmail, sendPasswordResetEmail } from '../services/email.service.js';

function generateJwt(user) {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function getDbUnavailableResponse() {
  const isAtlas = env.mongodbUri.startsWith('mongodb+srv://');
  const targetLabel = isAtlas ? 'MongoDB Atlas Cluster' : 'Local MongoDB (127.0.0.1:27017)';

  return {
    message: `Database service unavailable: Cannot connect to ${targetLabel}. Student registration requires a running database connection.`,
    code: 'DB_UNAVAILABLE',
    dependency: 'mongodb',
    target: targetLabel,
    resolution: isAtlas
      ? 'Ensure your MongoDB Atlas cluster is active and your current IP address is allowed in Atlas Network Access.'
      : 'Start your local MongoDB service (mongod) or configure a cloud MongoDB Atlas URI in backend/.env.',
  };
}

// Student Registration
export async function register(req, res, next) {
  try {
    const {
      name,
      studentId,
      email,
      password,
      confirmPassword,
      course,
      branch,
      semester,
      phone,
    } = req.body;

    // 1. Validate Input Fields first
    const errors = {};
    if (!name || !name.trim()) errors.name = 'Full name is required';
    if (!studentId || !studentId.trim()) errors.studentId = 'Roll number / Student ID is required';
    if (!email || !email.trim()) {
      errors.email = 'Email address is required';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        errors.email = 'Please provide a valid email address';
      }
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters long';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Confirm password is required';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (!course || !course.trim()) errors.course = 'Course / Degree is required';
    if (!branch || !branch.trim()) errors.branch = 'Branch / Department is required';
    if (!semester || !semester.trim()) errors.semester = 'Semester / Year is required';

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        message: 'Please fill in all required fields accurately.',
        errors,
      });
    }

    // 2. Database connection check
    if (!isDbConnected()) {
      await connectDB();
    }
    if (!isDbConnected()) {
      return res.status(503).json(getDbUnavailableResponse());
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedStudentId = studentId.trim().toUpperCase();

    // Check duplicate email
    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({
        message: 'An account with this email address already exists. Please sign in or use another email.',
        errors: { email: 'Email address already registered' },
      });
    }

    // Check duplicate studentId
    const existingStudentId = await User.findOne({ studentId: normalizedStudentId });
    if (existingStudentId) {
      return res.status(409).json({
        message: 'An account with this Roll Number / Student ID already exists.',
        errors: { studentId: 'Student ID already registered' },
      });
    }

    // Generate single-use verification token (24-hour expiry)
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Create student account - ALWAYS force role 'student', accountStatus 'pending', isVerified false
    const newUser = new User({
      name: name.trim(),
      studentId: normalizedStudentId,
      email: normalizedEmail,
      password,
      course: course.trim(),
      branch: branch.trim(),
      semester: semester.trim(),
      phone: phone ? phone.trim() : '',
      role: 'student',
      accountStatus: 'pending',
      isVerified: false,
      verificationToken,
      verificationTokenExpires,
    });

    await newUser.save();

    // Trigger verification email
    let emailResult = null;
    try {
      emailResult = await sendVerificationEmail({
        to: newUser.email,
        name: newUser.name,
        token: verificationToken,
      });
    } catch (mailErr) {
      console.error('[Auth Error] Failed to send verification email:', mailErr.message);
    }

    return res.status(201).json({
      message:
        'Registration successful! Please check your email to verify your address. College administrator approval will be required before you can access examinations.',
      user: newUser.toJSON(),
      emailDelivery: emailResult,
      stepsRequired: [
        '1. Verify your email address using the link sent to your inbox.',
        '2. Wait for college administrator review and account approval.',
      ],
    });
  } catch (error) {
    next(error);
  }
}

// Student & Admin Login
export async function login(req, res, next) {
  try {
    const { email, password, expectedRole } = req.body;

    // 1. Input validation first
    if (!email || !email.trim() || !password) {
      return res.status(400).json({
        message: 'Email and password are required.',
      });
    }

    // 2. Database connection check
    if (!isDbConnected()) {
      return res.status(503).json(getDbUnavailableResponse());
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find user by normalized email and explicitly select password
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({
        message: 'Invalid email address or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email address or password.',
      });
    }

    // Strict Role Validation
    if (expectedRole) {
      if (expectedRole === 'admin' && user.role !== 'admin') {
        return res.status(403).json({
          message: 'Access denied: You do not have administrator permissions.',
          code: 'ADMIN_ACCESS_REQUIRED',
        });
      }
      if (expectedRole === 'student' && user.role !== 'student') {
        return res.status(403).json({
          message: 'Access denied: Administrator accounts must sign in via the Administrator Gateway.',
          code: 'STUDENT_PORTAL_ONLY',
        });
      }
    }

    const token = generateJwt(user);

    return res.json({
      message: 'Sign in successful.',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}

// Verify Email
export async function verifyEmail(req, res, next) {
  try {
    const token = req.query.token || req.body?.token;

    // 1. Validation first
    if (!token) {
      return res.status(400).json({
        message: 'Verification token is required.',
        code: 'TOKEN_REQUIRED',
      });
    }

    // 2. Database connection check
    if (!isDbConnected()) {
      return res.status(503).json(getDbUnavailableResponse());
    }

    const user = await User.findOne({
      verificationToken: token,
      verificationTokenExpires: { $gt: Date.now() },
    }).select('+verificationToken +verificationTokenExpires');

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or expired email verification token. Please request a new verification link.',
        code: 'INVALID_OR_EXPIRED_TOKEN',
      });
    }

    // Mark verified and clear tokens to prevent reuse
    user.isVerified = true;
    user.verificationToken = null;
    user.verificationTokenExpires = null;
    await user.save();

    return res.json({
      message: 'Email address verified successfully!',
      accountStatus: user.accountStatus,
      statusMessage:
        user.accountStatus === 'approved'
          ? 'Your account is fully approved. You can now access examinations.'
          : 'Your email is verified. Your account is now pending college administrator approval.',
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}

// Resend Verification Email
export async function resendVerification(req, res, next) {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ message: 'Email address is required.' });
    }

    if (!isDbConnected()) {
      return res.status(503).json(getDbUnavailableResponse());
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+verificationToken +verificationTokenExpires');

    if (!user) {
      return res.json({
        message: 'If an unverified account exists with this email, a verification link has been sent.',
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        message: 'This email address is already verified. Please proceed to sign in.',
        code: 'ALREADY_VERIFIED',
      });
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    user.verificationToken = verificationToken;
    user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    let delivery = null;
    try {
      delivery = await sendVerificationEmail({
        to: user.email,
        name: user.name,
        token: verificationToken,
      });
    } catch (err) {
      console.error('[Resend Error]', err.message);
    }

    return res.json({
      message: 'Verification link sent to your email address.',
      emailDelivery: delivery,
    });
  } catch (error) {
    next(error);
  }
}

// Forgot Password
export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ message: 'Email address is required.' });
    }

    if (!isDbConnected()) {
      return res.status(503).json(getDbUnavailableResponse());
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.json({
        message: 'If an account exists with this email address, a password reset link has been dispatched.',
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    let delivery = null;
    try {
      delivery = await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        token: resetToken,
      });
    } catch (err) {
      console.error('[Forgot Password Error]', err.message);
    }

    return res.json({
      message: 'If an account exists with this email address, a password reset link has been dispatched.',
      emailDelivery: delivery,
    });
  } catch (error) {
    next(error);
  }
}

// Reset Password
export async function resetPassword(req, res, next) {
  try {
    const { token, newPassword, confirmPassword } = req.body;

    if (!token) {
      return res.status(400).json({ message: 'Password reset token is required.' });
    }

    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters long.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }

    if (!isDbConnected()) {
      return res.status(503).json(getDbUnavailableResponse());
    }

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or expired password reset token.',
        code: 'INVALID_OR_EXPIRED_TOKEN',
      });
    }

    user.password = newPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.json({
      message: 'Password reset successfully. You can now log in with your new password.',
    });
  } catch (error) {
    next(error);
  }
}

// Get Current User Profile
export async function getMe(req, res) {
  return res.json({
    user: req.user.toJSON(),
  });
}

// Get Dedicated Student Profile (enforces student role)
export async function getStudentProfile(req, res) {
  if (req.user.role !== 'student') {
    return res.status(403).json({
      message: 'Access restricted: Only student accounts can access this profile.',
      code: 'STUDENT_ROLE_REQUIRED',
    });
  }
  return res.json({
    student: req.user.toJSON(),
  });
}
