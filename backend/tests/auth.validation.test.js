import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';

async function withServer(run) {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('POST /api/auth/register fails with 400 when required fields are missing', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: '',
        email: 'invalid-email-format',
        password: 'short',
        confirmPassword: 'different-password',
      }),
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.errors);
    assert.equal(body.errors.name, 'Full name is required');
    assert.equal(body.errors.studentId, 'Roll number / Student ID is required');
    assert.equal(body.errors.email, 'Please provide a valid email address');
    assert.equal(body.errors.password, 'Password must be at least 8 characters long');
    assert.equal(body.errors.confirmPassword, 'Passwords do not match');
    assert.equal(body.errors.course, 'Course / Degree is required');
    assert.equal(body.errors.branch, 'Branch / Department is required');
    assert.equal(body.errors.semester, 'Semester / Year is required');
  });
});

test('POST /api/auth/login fails with 400 when email or password is missing', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '', password: '' }),
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.message, /Email and password are required/);
  });
});

test('POST /api/auth/verify-email fails with 400 when token is missing or invalid', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/auth/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.code, 'TOKEN_REQUIRED');
  });
});

test('GET /api/admin/students is protected and returns 401 when no token is supplied', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/admin/students`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.code, 'AUTH_TOKEN_MISSING');
  });
});

test('GET /api/admin/stats is protected and returns 401 when no token is supplied', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/admin/stats`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.code, 'AUTH_TOKEN_MISSING');
  });
});

test('GET /api/auth/check-exam-access returns 401 when unauthenticated', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/auth/check-exam-access`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.code, 'AUTH_TOKEN_MISSING');
  });
});
