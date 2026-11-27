import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LogIn,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Mail,
  KeyRound,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/ui/Button.jsx';
import { api, ApiError } from '../api/client.js';

export default function StudentLoginPage() {
  const { login, isAuthenticated, isStudent, isAdmin, studentUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const resetToken = searchParams.get('resetToken');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accountStatusNotice, setAccountStatusNotice] = useState(null);

  // Forgot password flow state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStatus, setForgotStatus] = useState(null);
  const [forgotLoading, setForgotLoading] = useState(false);

  // Reset password flow state (when resetToken exists in URL)
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetStatus, setResetStatus] = useState(null);
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    // If already authenticated as student, navigate to student dashboard
    if (isStudent && studentUser) {
      navigate('/student/dashboard');
    }
  }, [isStudent, studentUser, navigate]);

  const validate = () => {
    const errs = {};
    if (!email.trim()) {
      errs.email = 'Email address is required';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        errs.email = 'Please provide a valid email address';
      }
    }

    if (!password) {
      errs.password = 'Password is required';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setAccountStatusNotice(null);

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const response = await login({ email, password, expectedRole: 'student' });
      const user = response.user;

      // Handle account statuses
      if (!user.isVerified) {
        setAccountStatusNotice({
          type: 'unverified',
          title: 'Email Verification Required',
          message:
            'Your email address has not been verified yet. Please verify your email before taking examinations.',
          email: user.email,
        });
        return;
      }

      if (user.accountStatus === 'rejected') {
        setAccountStatusNotice({
          type: 'rejected',
          title: 'Account Registration Rejected',
          message: `Your registration was reviewed and rejected by the administration.${
            user.statusReason ? ` Reason: ${user.statusReason}` : ''
          }`,
        });
        return;
      }

      if (user.accountStatus === 'suspended') {
        setAccountStatusNotice({
          type: 'suspended',
          title: 'Account Suspended',
          message: `Your student account has been suspended by the examination controller.${
            user.statusReason ? ` Reason: ${user.statusReason}` : ''
          } Please contact the examination cell.`,
        });
        return;
      }

      // Approved or Pending goes to Student Dashboard (dashboard displays appropriate approval status banner)
      navigate('/student/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Network connection error. Please ensure the backend server is running.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;

    setForgotLoading(true);
    setForgotStatus(null);
    try {
      const res = await api.post('/auth/forgot-password', { email: forgotEmail.trim() });
      setForgotStatus({
        type: 'success',
        message: res.message || 'Password reset link has been dispatched to your email.',
        delivery: res.emailDelivery,
      });
    } catch (err) {
      setForgotStatus({
        type: 'error',
        message: err.message || 'Failed to dispatch password reset request.',
      });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 8) {
      setResetStatus({ type: 'error', message: 'Password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setResetStatus({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setResetLoading(true);
    setResetStatus(null);
    try {
      const res = await api.post('/auth/reset-password', {
        token: resetToken,
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      setResetStatus({
        type: 'success',
        message: res.message || 'Password reset successfully. You can now log in.',
      });
    } catch (err) {
      setResetStatus({
        type: 'error',
        message: err.message || 'Failed to reset password. The link may have expired.',
      });
    } finally {
      setResetLoading(false);
    }
  };

  // Render Password Reset Form if `resetToken` is present in URL
  if (resetToken) {
    return (
      <div className="bg-surface py-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-md rounded-xl border border-line bg-white p-6 sm:p-8 shadow-panel">
          <div className="text-center">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-navy-900 mb-3">
              <KeyRound size={24} />
            </div>
            <h1 className="font-serif text-2xl font-bold tracking-tight text-navy-950">Set New Password</h1>
            <p className="mt-1 text-xs text-muted">Create a secure new password for your student portal account.</p>
          </div>

          {resetStatus && (
            <div
              className={`mt-6 rounded-lg p-3.5 text-xs ${
                resetStatus.type === 'success'
                  ? 'bg-success-soft text-success border border-success/30'
                  : 'bg-danger-soft text-danger border border-danger/30'
              }`}
            >
              {resetStatus.message}
            </div>
          )}

          {resetStatus?.type === 'success' ? (
            <div className="mt-6">
              <Button to="/login" className="w-full">
                Sign In with New Password
              </Button>
            </div>
          ) : (
            <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-navy-900 mb-1">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full rounded-md border border-line px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-navy-900 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-md border border-line px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={resetLoading}>
                {resetLoading ? 'Saving Password...' : 'Reset Password'}
              </Button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface py-16 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md rounded-xl border border-line bg-white p-6 sm:p-8 shadow-panel">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-navy-900 mb-3">
            <LogIn size={24} />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-navy-950">Student Sign In</h1>
          <p className="mt-2 text-xs sm:text-sm text-muted">
            Access your examination dashboard, upcoming tests, and academic results.
          </p>
        </div>

        {/* Global Server Error Alert */}
        {serverError && (
          <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-xs sm:text-sm text-danger">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Sign In Failed</p>
              <p className="mt-0.5">{serverError}</p>
            </div>
          </div>
        )}

        {/* Account Status Notice (Unverified / Rejected / Suspended) */}
        {accountStatusNotice && (
          <div
            className={`mt-6 rounded-lg border p-4 text-xs sm:text-sm ${
              accountStatusNotice.type === 'unverified'
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-danger/30 bg-danger-soft text-danger'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {accountStatusNotice.type === 'unverified' ? (
                <Clock size={18} className="mt-0.5 shrink-0 text-amber-700" />
              ) : (
                <ShieldAlert size={18} className="mt-0.5 shrink-0 text-danger" />
              )}
              <div className="space-y-1">
                <p className="font-semibold">{accountStatusNotice.title}</p>
                <p className="text-xs leading-relaxed">{accountStatusNotice.message}</p>
                {accountStatusNotice.type === 'unverified' && (
                  <div className="pt-2">
                    <Link
                      to={`/verify-email?email=${encodeURIComponent(accountStatusNotice.email)}`}
                      className="inline-flex items-center gap-1 font-semibold text-accent-600 hover:underline text-xs"
                    >
                      <span>Proceed to Email Verification</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-navy-900 mb-1">
              Email Address
            </label>
            <input
              type="email"
              id="login-email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                if (serverError) setServerError('');
              }}
              placeholder="student@example.com"
              className={`w-full rounded-md border px-3.5 py-2.5 text-sm text-ink outline-none transition ${
                errors.email
                  ? 'border-danger focus:ring-1 focus:ring-danger'
                  : 'border-line focus:border-accent-500 focus:ring-1 focus:ring-accent-500'
              }`}
            />
            {errors.email && <p className="mt-1 text-xs text-danger">{errors.email}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-password" class="block text-xs font-medium text-navy-900">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs text-accent-600 hover:text-accent-500 hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                id="login-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  if (serverError) setServerError('');
                }}
                placeholder="Enter your password"
                className={`w-full rounded-md border px-3.5 py-2.5 pr-10 text-sm text-ink outline-none transition ${
                  errors.password
                    ? 'border-danger focus:ring-1 focus:ring-danger'
                    : 'border-line focus:border-accent-500 focus:ring-1 focus:ring-accent-500'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy-900"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs text-danger">{errors.password}</p>}
          </div>

          <Button type="submit" size="md" className="w-full text-sm mt-2" disabled={isSubmitting}>
            {isSubmitting ? 'Verifying Credentials...' : 'Sign In'}
          </Button>
        </form>

        {/* Link to Registration */}
        <div className="mt-6 border-t border-line pt-4 text-center text-xs sm:text-sm text-muted">
          Don't have a student account yet?{' '}
          <Link to="/register" className="font-semibold text-navy-900 hover:text-accent-600 underline underline-offset-4">
            Register now
          </Link>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-line bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h3 className="font-serif text-lg font-bold text-navy-950">Reset Account Password</h3>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="text-muted hover:text-navy-900 text-lg font-bold"
              >
                &times;
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Enter your registered student email address. We will send a single-use secure reset link.
            </p>

            {forgotStatus && (
              <div
                className={`mt-4 rounded-lg p-3 text-xs ${
                  forgotStatus.type === 'success'
                    ? 'bg-success-soft text-success border border-success/30'
                    : 'bg-danger-soft text-danger border border-danger/30'
                }`}
              >
                <p>{forgotStatus.message}</p>
                {forgotStatus.delivery?.mode === 'development' && (
                  <p className="mt-2 text-[11px] font-mono break-all bg-white p-1 rounded border border-amber-200 text-amber-800">
                    Dev Link: {forgotStatus.delivery.resetUrl}
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleForgotPassword} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-navy-900 mb-1">Registered Email</label>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full rounded-md border border-line px-3.5 py-2 text-sm text-ink outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500"
                  required
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button variant="ghost" size="sm" onClick={() => setShowForgotModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={forgotLoading}>
                  {forgotLoading ? 'Dispatching...' : 'Send Reset Link'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
