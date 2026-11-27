import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { isDbConnected } from '../config/db.js';

export async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Authentication required. No token provided.',
      code: 'AUTH_TOKEN_MISSING',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, env.jwtSecret);

    if (!isDbConnected()) {
      return res.status(503).json({
        message: 'Database is not currently connected. Please configure MongoDB.',
        code: 'DB_UNAVAILABLE',
      });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        message: 'Account not found or token has been revoked.',
        code: 'USER_NOT_FOUND',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Your session has expired. Please sign in again.',
        code: 'TOKEN_EXPIRED',
      });
    }
    return res.status(401).json({
      message: 'Invalid authentication token.',
      code: 'INVALID_TOKEN',
    });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.', code: 'UNAUTHORIZED' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: Access restricted to [${allowedRoles.join(', ')}] accounts.`,
        code: 'FORBIDDEN_ROLE',
      });
    }

    next();
  };
}

export function requireApprovedStudent(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.', code: 'UNAUTHORIZED' });
  }

  if (req.user.role !== 'student') {
    return res.status(403).json({
      message: 'Only students can access examination actions.',
      code: 'NOT_A_STUDENT',
    });
  }

  if (!req.user.isVerified) {
    return res.status(403).json({
      message: 'Your email address is not verified yet. Please verify your email before taking examinations.',
      code: 'EMAIL_NOT_VERIFIED',
    });
  }

  if (req.user.accountStatus === 'pending') {
    return res.status(403).json({
      message: 'Your account is pending review by the college administration. Please wait for approval.',
      code: 'ACCOUNT_PENDING_APPROVAL',
    });
  }

  if (req.user.accountStatus === 'rejected') {
    return res.status(403).json({
      message: `Your account registration was rejected by the college administration.${req.user.statusReason ? ` Reason: ${req.user.statusReason}` : ''}`,
      code: 'ACCOUNT_REJECTED',
    });
  }

  if (req.user.accountStatus === 'suspended') {
    return res.status(403).json({
      message: `Your student account has been suspended by the administration.${req.user.statusReason ? ` Reason: ${req.user.statusReason}` : ''} Contact the examination cell.`,
      code: 'ACCOUNT_SUSPENDED',
    });
  }

  if (req.user.accountStatus !== 'approved') {
    return res.status(403).json({
      message: 'Your account is not approved for examinations.',
      code: 'ACCOUNT_NOT_APPROVED',
    });
  }

  next();
}
