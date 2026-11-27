import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { MailCheck, AlertCircle, CheckCircle2, RefreshCw, ArrowRight, Clock, ShieldCheck } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import { api, ApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const tokenFromUrl = searchParams.get('token') || '';
  const emailFromUrl = searchParams.get('email') || user?.email || '';

  const [tokenInput, setTokenInput] = useState(tokenFromUrl);
  const [resendEmail, setResendEmail] = useState(emailFromUrl);
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Resend state
  const [resending, setResending] = useState(false);
  const [resendResult, setResendResult] = useState(null);

  const performVerification = useCallback(async (tokenToVerify) => {
    if (!tokenToVerify) return;

    setVerifying(true);
    setErrorMsg('');
    try {
      const data = await api.post('/auth/verify-email', { token: tokenToVerify });
      setVerificationResult(data);
      // Refresh current session if user is logged in
      if (user) {
        refreshUser();
      }
    } catch (err) {
      setErrorMsg(err.message || 'Verification failed. The token may be invalid or expired.');
    } finally {
      setVerifying(false);
    }
  }, [user, refreshUser]);

  useEffect(() => {
    if (tokenFromUrl) {
      performVerification(tokenFromUrl);
    }
  }, [tokenFromUrl, performVerification]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    performVerification(tokenInput.trim());
  };

  const handleResend = async (e) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;

    setResending(true);
    setResendResult(null);
    try {
      const data = await api.post('/auth/resend-verification', { email: resendEmail.trim() });
      setResendResult({
        type: 'success',
        message: data.message || 'Verification link sent!',
        delivery: data.emailDelivery,
      });
    } catch (err) {
      setResendResult({
        type: 'error',
        message: err.message || 'Failed to resend verification email.',
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="bg-surface py-16 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-lg rounded-xl border border-line bg-white p-6 sm:p-10 shadow-panel">
        <div className="text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-navy-900 mb-3">
            <MailCheck size={26} />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-navy-950">Email Verification</h1>
          <p className="mt-2 text-xs sm:text-sm text-muted">
            Confirm your student email ownership to activate your account for administrator review.
          </p>
        </div>

        {/* Verifying Loader */}
        {verifying && (
          <div className="mt-8 rounded-lg border border-accent-200 bg-accent-50 p-6 text-center">
            <RefreshCw size={24} className="mx-auto animate-spin text-accent-600 mb-2" />
            <p className="text-sm font-semibold text-navy-900">Validating Verification Token...</p>
            <p className="text-xs text-muted mt-1">Please wait while we verify your student credentials.</p>
          </div>
        )}

        {/* Verification Success Screen */}
        {verificationResult && (
          <div className="mt-8 rounded-lg border border-success/30 bg-success-soft p-6 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success text-white">
              <CheckCircle2 size={28} />
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold text-navy-950">Email Successfully Verified!</h2>
              <p className="mt-1 text-xs sm:text-sm text-ink">{verificationResult.statusMessage}</p>
            </div>

            <div className="rounded-md border border-line bg-white p-4 text-left text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted">Email Status:</span>
                <span className="font-semibold text-success flex items-center gap-1">
                  <CheckCircle2 size={12} /> Verified
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Account Review Status:</span>
                <span
                  className={`font-semibold capitalize px-2 py-0.5 rounded text-[11px] ${
                    verificationResult.accountStatus === 'approved'
                      ? 'bg-success-soft text-success'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {verificationResult.accountStatus || 'Pending'}
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <Button to="/login" className="flex-1">
                Proceed to Sign In
              </Button>
              <Button to="/student/dashboard" variant="secondary" className="flex-1">
                Student Dashboard
              </Button>
            </div>
          </div>
        )}

        {/* Verification Error Screen */}
        {errorMsg && (
          <div className="mt-8 rounded-lg border border-danger/30 bg-danger-soft p-5 text-xs sm:text-sm text-danger">
            <div className="flex items-start gap-2.5">
              <AlertCircle size={20} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Verification Unsuccessful</p>
                <p className="mt-1">{errorMsg}</p>
                <p className="mt-2 text-xs text-ink">
                  Verification tokens are single-use and expire in 24 hours. You can request a fresh verification link
                  below.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Manual Token Entry Form (if not verified yet) */}
        {!verificationResult && !verifying && (
          <div className="mt-8 space-y-6">
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-navy-900 mb-1">
                  Paste Verification Token / Code
                </label>
                <input
                  type="text"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Paste 64-character verification token from your email"
                  className="w-full rounded-md border border-line px-3.5 py-2.5 text-xs sm:text-sm text-ink outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500 font-mono"
                />
              </div>
              <Button type="submit" size="md" className="w-full" disabled={!tokenInput.trim() || verifying}>
                Verify Token
              </Button>
            </form>

            {/* Resend Verification Section */}
            <div className="border-t border-line pt-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-navy-800 mb-2">
                Need a new verification link?
              </h3>
              <p className="text-xs text-muted mb-3">
                Enter your registered student email address to receive a fresh single-use verification link.
              </p>

              {resendResult && (
                <div
                  className={`mb-3 rounded-lg p-3 text-xs ${
                    resendResult.type === 'success'
                      ? 'bg-success-soft text-success border border-success/30'
                      : 'bg-danger-soft text-danger border border-danger/30'
                  }`}
                >
                  <p>{resendResult.message}</p>
                  {resendResult.delivery?.mode === 'development' && (
                    <div className="mt-2 text-[11px] font-mono break-all bg-white p-2 rounded border border-amber-200 text-amber-800">
                      <p className="font-sans font-semibold text-amber-900 mb-1">Dev Mode Generated Token:</p>
                      <p>Token: {resendResult.delivery.token}</p>
                      <button
                        type="button"
                        onClick={() => setTokenInput(resendResult.delivery.token)}
                        className="mt-1 text-xs text-accent-600 underline font-sans"
                      >
                        Auto-fill token above
                      </button>
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleResend} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="flex-1 rounded-md border border-line px-3.5 py-2 text-xs sm:text-sm text-ink outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500"
                  required
                />
                <Button type="submit" variant="secondary" size="sm" disabled={resending}>
                  {resending ? 'Sending...' : 'Resend Link'}
                </Button>
              </form>
            </div>
          </div>
        )}

        <div className="mt-8 border-t border-line pt-4 text-center text-xs text-muted">
          Need assistance with your registration? Contact the College Examination Cell or{' '}
          <Link to="/login" className="font-semibold text-navy-900 hover:text-accent-600 underline">
            Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
