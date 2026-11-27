import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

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

test('Role & Session Separation: Admin vs Student accounts', async () => {
  await withServer(async (base) => {
    // 1. Admin login via admin portal endpoint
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
    const adminData = await adminLoginRes.json();
    assert.equal(adminData.user.role, 'admin');
    assert.equal(adminData.user.name, 'Chief Examination Controller');
    const adminToken = adminData.token;

    // 2. Student login via student portal endpoint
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
    const studentData = await studentLoginRes.json();
    assert.equal(studentData.user.role, 'student');
    assert.equal(studentData.user.name, 'Rahul Sharma');
    assert.equal(studentData.user.studentId, '21BCSE001');
    const studentToken = studentData.token;

    // 3. Admin attempting to log in on student portal (expectedRole: 'student') is rejected
    const adminOnStudentPortal = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@secureexam.edu',
        password: 'Admin@Secure2026',
        expectedRole: 'student',
      }),
    });
    assert.equal(adminOnStudentPortal.status, 403);
    const adminOnStudentData = await adminOnStudentPortal.json();
    assert.equal(adminOnStudentData.code, 'STUDENT_PORTAL_ONLY');

    // 4. Student attempting to log in on admin portal (expectedRole: 'admin') is rejected
    const studentOnAdminPortal = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'rahul.sharma@gmail.com',
        password: 'Password@123',
        expectedRole: 'admin',
      }),
    });
    assert.equal(studentOnAdminPortal.status, 403);
    const studentOnAdminData = await studentOnAdminPortal.json();
    assert.equal(studentOnAdminData.code, 'ADMIN_ACCESS_REQUIRED');

    // 5. Admin token accessing student profile endpoint is rejected with 403
    const adminOnStudentProfile = await fetch(`${base}/api/auth/student-profile`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminOnStudentProfile.status, 403);
    const adminOnStudentProfileData = await adminOnStudentProfile.json();
    assert.equal(adminOnStudentProfileData.code, 'FORBIDDEN_ROLE');

    // 6. Student token accessing student profile returns student's own details
    const studentProfileRes = await fetch(`${base}/api/auth/student-profile`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(studentProfileRes.status, 200);
    const studentProfileData = await studentProfileRes.json();
    assert.equal(studentProfileData.student.role, 'student');
    assert.equal(studentProfileData.student.name, 'Rahul Sharma');
    assert.equal(studentProfileData.student.studentId, '21BCSE001');

    // 7. Student token accessing admin API is strictly rejected
    const studentOnAdminApi = await fetch(`${base}/api/admin/students`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(studentOnAdminApi.status, 403);
    const studentOnAdminApiData = await studentOnAdminApi.json();
    assert.equal(studentOnAdminApiData.code, 'FORBIDDEN_ROLE');

    // 8. Approved student accessing GET /api/exams/published returns 200 with empty array (no demo exams injected)
    const publishedExamsRes = await fetch(`${base}/api/exams/published`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(publishedExamsRes.status, 200);
    const publishedExamsData = await publishedExamsRes.json();
    assert.ok(Array.isArray(publishedExamsData.exams));

    // 9. Admin attempting to access student exams endpoint is rejected
    const adminOnExamsRes = await fetch(`${base}/api/exams/published`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminOnExamsRes.status, 403);
  });
});

