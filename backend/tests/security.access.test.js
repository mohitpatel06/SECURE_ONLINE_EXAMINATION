import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { requireRole, requireApprovedStudent } from '../src/middleware/auth.js';
import { env } from '../src/config/env.js';

test('Password hashing and comparison with bcryptjs', async () => {
  const plainPassword = 'StudentSecretPassword123!';
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(plainPassword, salt);

  assert.notEqual(plainPassword, hash);
  const match = await bcrypt.compare(plainPassword, hash);
  assert.equal(match, true);

  const wrongMatch = await bcrypt.compare('WrongPassword456', hash);
  assert.equal(wrongMatch, false);
});

test('JWT signing and verification', () => {
  const payload = { id: 'user123', email: 'student@example.com', role: 'student' };
  const token = jwt.sign(payload, env.jwtSecret, { expiresIn: '1h' });

  const decoded = jwt.verify(token, env.jwtSecret);
  assert.equal(decoded.id, 'user123');
  assert.equal(decoded.email, 'student@example.com');
  assert.equal(decoded.role, 'student');
});

test('requireRole middleware rejects unauthorized roles', () => {
  const adminOnly = requireRole('admin');

  // Student trying to access admin endpoint
  const reqStudent = { user: { role: 'student' } };
  let status = null;
  let jsonResponse = null;
  const resStudent = {
    status: (s) => {
      status = s;
      return {
        json: (data) => {
          jsonResponse = data;
        },
      };
    },
  };
  let nextCalled = false;

  adminOnly(reqStudent, resStudent, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(status, 403);
  assert.equal(jsonResponse.code, 'FORBIDDEN_ROLE');

  // Admin accessing admin endpoint
  const reqAdmin = { user: { role: 'admin' } };
  let adminNextCalled = false;
  adminOnly(reqAdmin, resStudent, () => {
    adminNextCalled = true;
  });
  assert.equal(adminNextCalled, true);
});

test('requireApprovedStudent middleware checks verification and account status', () => {
  const check = requireApprovedStudent;

  function mockRes() {
    let capturedStatus = null;
    let capturedJson = null;
    return {
      res: {
        status: (s) => {
          capturedStatus = s;
          return {
            json: (data) => {
              capturedJson = data;
            },
          };
        },
      },
      getStatus: () => capturedStatus,
      getJson: () => capturedJson,
    };
  }

  // 1. Unverified student
  const mock1 = mockRes();
  let next1 = false;
  check(
    { user: { role: 'student', isVerified: false, accountStatus: 'approved' } },
    mock1.res,
    () => {
      next1 = true;
    }
  );
  assert.equal(next1, false);
  assert.equal(mock1.getStatus(), 403);
  assert.equal(mock1.getJson().code, 'EMAIL_NOT_VERIFIED');

  // 2. Verified but pending approval
  const mock2 = mockRes();
  let next2 = false;
  check(
    { user: { role: 'student', isVerified: true, accountStatus: 'pending' } },
    mock2.res,
    () => {
      next2 = true;
    }
  );
  assert.equal(next2, false);
  assert.equal(mock2.getStatus(), 403);
  assert.equal(mock2.getJson().code, 'ACCOUNT_PENDING_APPROVAL');

  // 3. Rejected student
  const mock3 = mockRes();
  let next3 = false;
  check(
    { user: { role: 'student', isVerified: true, accountStatus: 'rejected', statusReason: 'Invalid Roll' } },
    mock3.res,
    () => {
      next3 = true;
    }
  );
  assert.equal(next3, false);
  assert.equal(mock3.getStatus(), 403);
  assert.equal(mock3.getJson().code, 'ACCOUNT_REJECTED');

  // 4. Suspended student
  const mock4 = mockRes();
  let next4 = false;
  check(
    { user: { role: 'student', isVerified: true, accountStatus: 'suspended' } },
    mock4.res,
    () => {
      next4 = true;
    }
  );
  assert.equal(next4, false);
  assert.equal(mock4.getStatus(), 403);
  assert.equal(mock4.getJson().code, 'ACCOUNT_SUSPENDED');

  // 5. Approved and verified student
  const mock5 = mockRes();
  let next5 = false;
  check(
    { user: { role: 'student', isVerified: true, accountStatus: 'approved' } },
    mock5.res,
    () => {
      next5 = true;
    }
  );
  assert.equal(next5, true);
  assert.equal(mock5.getStatus(), null);
});
