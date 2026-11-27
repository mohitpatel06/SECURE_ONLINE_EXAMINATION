import { Routes, Route } from 'react-router-dom';
import PublicLayout from './components/layout/PublicLayout.jsx';
import useScrollToHash from './hooks/useScrollToHash.js';
import LandingPage from './pages/LandingPage.jsx';
import StudentLoginPage from './pages/StudentLoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import VerifyEmailPage from './pages/VerifyEmailPage.jsx';
import StudentDashboardPage from './pages/StudentDashboardPage.jsx';
import StudentResultHistoryPage from './pages/StudentResultHistoryPage.jsx';
import StudentResultPage from './pages/StudentResultPage.jsx';
import ExamInstructionsPage from './pages/ExamInstructionsPage.jsx';
import ExamEnginePage from './pages/ExamEnginePage.jsx';
import AdminPortalPage from './pages/AdminPortalPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import { StudentRoute } from './components/common/ProtectedRoute.jsx';

export default function App() {
  useScrollToHash();

  return (
    <Routes>
      {/* Public and Student Workspace */}
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="login" element={<StudentLoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route
          path="student/dashboard"
          element={
            <StudentRoute>
              <StudentDashboardPage />
            </StudentRoute>
          }
        />
        <Route
          path="student/results"
          element={
            <StudentRoute>
              <StudentResultHistoryPage />
            </StudentRoute>
          }
        />
        <Route
          path="student/exams/:id/result"
          element={
            <StudentRoute>
              <StudentResultPage />
            </StudentRoute>
          }
        />
        <Route
          path="student/exams/:id/instructions"
          element={
            <StudentRoute>
              <ExamInstructionsPage />
            </StudentRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Standalone Distraction-Free Proctored Exam Engine */}
      <Route
        path="student/exams/:id/take"
        element={
          <StudentRoute>
            <ExamEnginePage />
          </StudentRoute>
        }
      />

      {/* Standalone Administrator Gateway:
          Deliberately unlinked in public navbar and footer.
          Protected by backend role check & database authorization. */}
      <Route path="secure-admin-portal" element={<AdminPortalPage />} />
    </Routes>
  );
}
