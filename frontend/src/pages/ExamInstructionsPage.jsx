import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  Calendar,
  BookOpen,
  Award,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Eye,
  Monitor,
  Check,
  ChevronLeft,
} from 'lucide-react';
import { api, ApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/ui/Button.jsx';

export default function ExamInstructionsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { studentUser } = useAuth();

  const [examData, setExamData] = useState(null);
  const [timing, setTiming] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/exams/${id}/instructions`, { role: 'student' })
      .then((res) => {
        setExamData(res.exam);
        setTiming(res.timing);
        setAttempt(res.attempt);
      })
      .catch((err) => {
        setError(err.message || 'Failed to load examination instructions.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleStartExam = () => {
    if (!agreed && !attempt) {
      alert('Please check the agreement box indicating you have read and accepted the rules.');
      return;
    }

    // Try entering fullscreen if supported
    try {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // Fullscreen not critical
    }

    navigate(`/student/exams/${id}/take`);
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-16rem)] flex flex-col items-center justify-center py-24 text-muted bg-surface">
        <RefreshCw size={28} className="animate-spin text-navy-900 mb-3" />
        <p className="text-sm font-semibold text-navy-900">Validating examination eligibility & instructions...</p>
      </div>
    );
  }

  if (error || !examData) {
    return (
      <div className="min-h-[calc(100vh-16rem)] flex flex-col items-center justify-center py-24 px-4 bg-surface">
        <div className="max-w-md w-full rounded-2xl border border-line bg-white p-8 text-center shadow-panel">
          <AlertTriangle size={36} className="text-danger mx-auto mb-3" />
          <h2 className="font-serif text-xl font-bold text-navy-950">Access Restricted</h2>
          <p className="text-xs text-muted mt-2">{error || 'This examination could not be loaded.'}</p>
          <div className="mt-6">
            <Link
              to="/student/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 transition"
            >
              <ChevronLeft size={14} />
              <span>Return to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isWindowOpen = timing?.isWindowOpen;
  const isWindowClosed = timing?.isWindowClosed;
  const isAlreadySubmitted = attempt?.status === 'submitted' || attempt?.status === 'evaluated';
  const hasActiveAttempt = attempt?.status === 'in_progress';

  return (
    <div className="bg-surface min-h-[calc(100vh-16rem)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Back link */}
        <Link
          to="/student/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-navy-900 transition"
        >
          <ChevronLeft size={14} />
          <span>Back to Student Dashboard</span>
        </Link>

        {/* Main Instructions Card */}
        <div className="rounded-2xl border border-line bg-white p-6 sm:p-8 shadow-panel space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-line">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 border border-accent-300 px-3 py-0.5 text-xs font-bold text-accent-800">
                <ShieldCheck size={13} /> Official Proctored Examination
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-navy-950 pt-1">
                {examData.title}
              </h1>
              <p className="text-xs text-muted">
                Subject: <strong className="text-navy-900">{examData.subject}</strong> &bull; Enrolled Student:{' '}
                <strong>{studentUser?.name}</strong> ({studentUser?.studentId || 'N/A'})
              </p>
            </div>

            {isAlreadySubmitted ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 border border-emerald-300 px-3 py-1.5 text-xs font-bold text-emerald-800">
                <CheckCircle2 size={14} /> Already Submitted
              </span>
            ) : hasActiveAttempt ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 border border-amber-300 px-3 py-1.5 text-xs font-bold text-amber-900">
                <Clock size={14} /> Attempt In Progress
              </span>
            ) : isWindowOpen ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 border border-emerald-300 px-3 py-1.5 text-xs font-bold text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-600 animate-ping"></span>
                Window Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-100 border border-blue-300 px-3 py-1.5 text-xs font-bold text-blue-800">
                <Clock size={14} /> Window Opens Soon
              </span>
            )}
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-line bg-surface/50 p-4 text-center">
              <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block">Duration</span>
              <span className="mt-1 font-serif text-xl font-bold text-navy-950 flex items-center justify-center gap-1">
                <Clock size={16} className="text-navy-900" />
                {examData.durationMinutes} Min
              </span>
            </div>

            <div className="rounded-xl border border-line bg-surface/50 p-4 text-center">
              <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block">Total Questions</span>
              <span className="mt-1 font-serif text-xl font-bold text-navy-950 flex items-center justify-center gap-1">
                <BookOpen size={16} className="text-navy-900" />
                {examData.questionCount}
              </span>
            </div>

            <div className="rounded-xl border border-line bg-surface/50 p-4 text-center">
              <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block">Total Marks</span>
              <span className="mt-1 font-serif text-xl font-bold text-navy-950 flex items-center justify-center gap-1">
                <Award size={16} className="text-navy-900" />
                {examData.totalMarks}
              </span>
            </div>

            <div className="rounded-xl border border-line bg-surface/50 p-4 text-center">
              <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block">Passing Marks</span>
              <span className="mt-1 font-serif text-xl font-bold text-emerald-700 flex items-center justify-center gap-1">
                <CheckCircle2 size={16} className="text-emerald-700" />
                {examData.passingMarks}
              </span>
            </div>
          </div>

          {/* Schedule Windows */}
          <div className="rounded-xl border border-line bg-surface/30 p-4 text-xs space-y-1.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between text-muted gap-1">
              <span>Scheduled Window Opens:</span>
              <strong className="text-navy-950">
                {examData.startTime ? new Date(examData.startTime).toLocaleString() : 'Open'}
              </strong>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between text-muted gap-1">
              <span>Scheduled Window Closes:</span>
              <strong className="text-navy-950">
                {examData.endTime ? new Date(examData.endTime).toLocaleString() : 'Open'}
              </strong>
            </div>
          </div>

          {/* Instructions Statement */}
          <div className="space-y-3">
            <h3 className="font-serif text-base font-bold text-navy-950">
              Examination Instructions & Code of Conduct
            </h3>

            <div className="rounded-xl border border-line bg-surface/40 p-5 text-xs text-slate-700 space-y-3 whitespace-pre-line font-sans leading-relaxed">
              {examData.instructions ||
                '1. Please ensure you are in a quiet, well-lit room with no unauthorized materials.\n2. Do not switch tabs or minimize the browser window during the test.\n3. The system enforces server-side deadline tracking. Your exam will automatically submit once time expires.\n4. You can navigate between questions using the Question Palette on the right panel.\n5. Click "Save & Next" to record your selected answer in the database.'}
            </div>
          </div>

          {/* Security & Activity Monitoring Policy */}
          <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-xs text-amber-900 space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-950">
              <Monitor size={16} className="shrink-0 text-amber-700" />
              <span>Proctoring & Anti-Cheating Protocol Notice</span>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-800">
              Browser visibility changes, tab switching, and fullscreen exits are recorded as activity events in your exam
              log. Note: Browser-based monitoring is assistive; multiple flags may be reviewed by the examination cell.
              Maintain focus on the test window until final submission.
            </p>
          </div>

          {/* Agreement Checkbox */}
          {!isAlreadySubmitted && (
            <div className="pt-2">
              <label className="flex items-start gap-3 p-4 rounded-xl border border-line bg-surface/50 hover:bg-surface cursor-pointer transition">
                <input
                  type="checkbox"
                  checked={agreed || Boolean(hasActiveAttempt)}
                  disabled={Boolean(hasActiveAttempt)}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-navy-900"
                />
                <span className="text-xs text-navy-950 select-none">
                  <strong>Declaration:</strong> I confirm that I am {studentUser?.name} ({studentUser?.studentId || 'Student'}),
                  I have read and agree to comply with all examination regulations, and I will not use any external aids
                  or unfair practices.
                </span>
              </label>
            </div>
          )}

          {/* Launch Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-line">
            <Link
              to="/student/dashboard"
              className="text-xs text-muted hover:text-navy-950 transition font-medium order-2 sm:order-1"
            >
              Cancel & Return to Dashboard
            </Link>

            <div className="order-1 sm:order-2 w-full sm:w-auto">
              {isAlreadySubmitted ? (
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted">You have completed this examination.</span>
                  <Link
                    to="/student/dashboard"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-navy-800 transition"
                  >
                    <span>View Dashboard</span>
                  </Link>
                </div>
              ) : hasActiveAttempt ? (
                <Button
                  type="button"
                  onClick={handleStartExam}
                  size="md"
                  className="w-full sm:w-auto inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-bold"
                >
                  <Clock size={16} />
                  <span>Resume Active Exam</span>
                  <ArrowRight size={15} />
                </Button>
              ) : isWindowClosed ? (
                <button
                  type="button"
                  disabled
                  className="w-full sm:w-auto rounded-lg bg-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-500 cursor-not-allowed"
                >
                  Examination Window Has Closed
                </button>
              ) : !isWindowOpen ? (
                <button
                  type="button"
                  disabled
                  className="w-full sm:w-auto rounded-lg bg-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-500 cursor-not-allowed"
                >
                  Opens at {new Date(examData.startTime).toLocaleTimeString()}
                </button>
              ) : (
                <Button
                  type="button"
                  onClick={handleStartExam}
                  disabled={!agreed}
                  size="md"
                  className="w-full sm:w-auto inline-flex items-center gap-2 bg-navy-900 hover:bg-navy-800 text-white font-bold disabled:opacity-50"
                >
                  <span>Start Examination</span>
                  <ArrowRight size={15} />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
