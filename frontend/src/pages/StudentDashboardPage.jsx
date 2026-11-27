import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  ShieldCheck,
  Clock,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Calendar,
  BookOpen,
  ArrowRight,
  RefreshCw,
  FileCheck,
  Award,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/ui/Button.jsx';
import { api, ApiError } from '../api/client.js';

export default function StudentDashboardPage() {
  const { studentUser, isStudent, isStudentLoading, fetchStudentProfile } = useAuth();
  const navigate = useNavigate();
  const [examAccessTest, setExamAccessTest] = useState(null);
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [publishedExams, setPublishedExams] = useState([]);
  const [loadingExams, setLoadingExams] = useState(false);
  const [selectedExamForPreview, setSelectedExamForPreview] = useState(null);

  // Fetch real published exams for verified and approved student
  useEffect(() => {
    if (studentUser?.isVerified && studentUser?.accountStatus === 'approved') {
      setLoadingExams(true);
      api
        .get('/exams/published', { role: 'student' })
        .then((res) => setPublishedExams(res.exams || []))
        .catch(() => setPublishedExams([]))
        .finally(() => setLoadingExams(false));
    } else {
      setPublishedExams([]);
    }
  }, [studentUser]);

  // Enforce role boundary: only authenticated students can access the student dashboard
  useEffect(() => {
    if (!isStudentLoading) {
      if (!isStudent || !studentUser) {
        navigate('/login', { replace: true });
      }
    }
  }, [isStudentLoading, isStudent, studentUser, navigate]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchStudentProfile();
    if (studentUser?.isVerified && studentUser?.accountStatus === 'approved') {
      try {
        const res = await api.get('/exams/published', { role: 'student' });
        setPublishedExams(res.exams || []);
      } catch {
        setPublishedExams([]);
      }
    }
    setRefreshing(false);
  };

  const handleCheckExamEligibility = async () => {
    setCheckingAccess(true);
    setExamAccessTest(null);
    try {
      const res = await api.get('/auth/check-exam-access');
      setExamAccessTest({ success: true, message: res.message, student: res.student });
    } catch (err) {
      setExamAccessTest({
        success: false,
        message: err.message || 'Access denied by examination security middleware.',
        code: err.code,
      });
    } finally {
      setCheckingAccess(false);
    }
  };

  if (isStudentLoading || !studentUser) {
    return (
      <div className="bg-surface min-h-[calc(100vh-16rem)] flex flex-col items-center justify-center py-24 text-muted">
        <RefreshCw size={28} className="animate-spin text-navy-900 mb-3" />
        <p className="text-sm font-semibold text-navy-900">Validating student profile...</p>
      </div>
    );
  }

  // Bind all dashboard fields strictly to authenticated studentUser
  const user = studentUser;
  const isVerified = Boolean(studentUser.isVerified);
  const isApproved = studentUser.accountStatus === 'approved';
  const accountStatus = studentUser.accountStatus;

  return (
    <div className="bg-surface min-h-[calc(100vh-16rem)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Student Profile Overview Header */}
        <div className="rounded-xl border border-line bg-white p-6 sm:p-8 shadow-panel">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-navy-900 text-white font-serif text-2xl font-bold">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'S'}
              </span>
              <div>
                <h1 className="font-serif text-2xl font-bold text-navy-950">{user?.name || 'Student Portal'}</h1>
                <p className="text-sm text-muted">
                  Roll No: <span className="font-mono font-semibold text-ink">{user?.studentId || 'N/A'}</span> &bull;{' '}
                  {user?.course || 'Enrolled Student'}
                </p>
                <p className="text-xs text-muted mt-0.5">
                  {user?.branch} &bull; {user?.semester}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-surface transition"
                title="Refresh Account Status"
              >
                <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
                <span>Refresh Status</span>
              </button>
            </div>
          </div>

          {/* Account Status Badges Row */}
          <div className="mt-6 pt-6 border-t border-line grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Email Verification Pill */}
            <div className="rounded-lg border border-line p-3.5 bg-surface/50">
              <p className="text-[11px] font-medium text-muted uppercase tracking-wider">Email Verification</p>
              <div className="mt-1.5 flex items-center gap-2">
                {isVerified ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-success bg-success-soft px-2.5 py-0.5 rounded-full border border-success/20">
                    <CheckCircle2 size={12} /> Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300">
                    <Clock size={12} /> Unverified
                  </span>
                )}
                <span className="text-xs text-muted truncate">{user?.email}</span>
              </div>
            </div>

            {/* Account Approval Status Pill */}
            <div className="rounded-lg border border-line p-3.5 bg-surface/50">
              <p className="text-[11px] font-medium text-muted uppercase tracking-wider">Administrator Approval</p>
              <div className="mt-1.5">
                {accountStatus === 'approved' && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-success bg-success-soft px-2.5 py-0.5 rounded-full border border-success/20">
                    <CheckCircle2 size={12} /> Approved
                  </span>
                )}
                {accountStatus === 'pending' && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300">
                    <Clock size={12} /> Pending Review
                  </span>
                )}
                {accountStatus === 'rejected' && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-danger bg-danger-soft px-2.5 py-0.5 rounded-full border border-danger/20">
                    <XCircle size={12} /> Rejected
                  </span>
                )}
                {accountStatus === 'suspended' && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-danger bg-danger-soft px-2.5 py-0.5 rounded-full border border-danger/20">
                    <AlertTriangle size={12} /> Suspended
                  </span>
                )}
              </div>
            </div>

            {/* Academic Department */}
            <div className="rounded-lg border border-line p-3.5 bg-surface/50">
              <p className="text-[11px] font-medium text-muted uppercase tracking-wider">Department</p>
              <p className="mt-1 text-xs font-semibold text-navy-950 truncate">{user?.branch || 'General'}</p>
            </div>

            {/* Examination Eligibility Summary */}
            <div className="rounded-lg border border-line p-3.5 bg-surface/50">
              <p className="text-[11px] font-medium text-muted uppercase tracking-wider">Examination Access</p>
              <p className="mt-1 text-xs font-semibold">
                {isVerified && isApproved ? (
                  <span className="text-success font-bold">Authorized & Eligible</span>
                ) : (
                  <span className="text-amber-800 font-bold">Locked (Pending Conditions)</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Status Banners based on current account state */}

        {/* 1. Unverified Email Banner */}
        {!isVerified && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-200 text-amber-900">
                <Clock size={20} />
              </div>
              <div className="space-y-2">
                <h2 className="font-serif text-lg font-bold text-amber-950">Action Required: Verify Email Address</h2>
                <p className="text-sm text-amber-900 leading-relaxed">
                  Your email address (<strong>{user?.email}</strong>) is currently unverified. Security policy requires
                  email verification before examinations can be unlocked or approved by the administration.
                </p>
                <div className="pt-2">
                  <Button
                    to={`/verify-email?email=${encodeURIComponent(user?.email || '')}`}
                    size="sm"
                    className="bg-amber-900 hover:bg-amber-950 border-amber-900"
                  >
                    Verify Email Now
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. Pending Approval Banner */}
        {isVerified && accountStatus === 'pending' && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-200 text-blue-900">
                <Clock size={20} />
              </div>
              <div className="space-y-2">
                <h2 className="font-serif text-lg font-bold text-blue-950">Registration Pending Administrator Approval</h2>
                <p className="text-sm text-blue-900 leading-relaxed">
                  Your email address is verified. Your student profile is currently queued for review by the College
                  Examination Cell. Once an administrator validates your enrollment details (Roll Number, Course, and
                  Branch), scheduled examinations will be made accessible automatically.
                </p>
                <p className="text-xs text-blue-800">
                  You do not need to resubmit your details. You can click &quot;Refresh Status&quot; above at any time to
                  check for updates.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 3. Rejected Account Banner */}
        {accountStatus === 'rejected' && (
          <div className="rounded-xl border border-danger/30 bg-danger-soft p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-danger text-white">
                <XCircle size={20} />
              </div>
              <div className="space-y-2">
                <h2 className="font-serif text-lg font-bold text-danger">Registration Rejected by Administration</h2>
                <p className="text-sm text-ink leading-relaxed">
                  Your student account registration was rejected during administrative verification.
                  {user?.statusReason && (
                    <span className="block mt-1 font-semibold text-danger">
                      Administrative Remark: {user.statusReason}
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted">
                  Please contact the College Examination Cell or your Department Coordinator with valid enrollment
                  documentation.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 4. Suspended Account Banner */}
        {accountStatus === 'suspended' && (
          <div className="rounded-xl border border-danger/30 bg-danger-soft p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-danger text-white">
                <AlertTriangle size={20} />
              </div>
              <div className="space-y-2">
                <h2 className="font-serif text-lg font-bold text-danger">Account Suspended</h2>
                <p className="text-sm text-ink leading-relaxed">
                  Your student examination account has been placed under administrative suspension.
                  {user?.statusReason && (
                    <span className="block mt-1 font-semibold text-danger">
                      Administrative Reason: {user.statusReason}
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted">
                  Access to take new examinations or review in-progress attempts is disabled during suspension.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 5. Approved Status Banner */}
        {isVerified && accountStatus === 'approved' && (
          <div className="rounded-xl border border-success/30 bg-success-soft p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-success text-white">
                <CheckCircle2 size={20} />
              </div>
              <div className="space-y-1">
                <h2 className="font-serif text-lg font-bold text-navy-950">Account Approved & Verified</h2>
                <p className="text-sm text-ink leading-relaxed">
                  Your account has been fully verified and approved by the college administration. You are authorized to
                  take scheduled examinations for <strong className="text-navy-900">{user?.course}</strong> (
                  {user?.branch}).
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Results & Scorecards Quick Banner */}
        <div className="rounded-xl border border-line bg-gradient-to-r from-navy-950 to-navy-900 text-white p-5 shadow-panel flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-accent-300 border border-white/10">
              <Award size={22} />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold">Examination Results & Performance Scorecards</h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Review evaluated marks, percentages, detailed answer sheets, and historical performance records.
              </p>
            </div>
          </div>
          <Link
            to="/student/results"
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-500 px-4 py-2 text-xs font-bold text-navy-950 hover:bg-accent-400 transition shrink-0 shadow-xs"
          >
            <span>View My Results</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* Examination Security Authorization Check Tool */}
        <div className="rounded-xl border border-line bg-white p-6 shadow-panel">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-serif text-lg font-bold text-navy-950">Backend Examination Access Test</h2>
              <p className="text-xs text-muted mt-0.5">
                Validates server-side middleware: verifies both email verification and administrator approval.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCheckExamEligibility}
              disabled={checkingAccess}
              className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60 transition"
            >
              <FileCheck size={14} />
              <span>{checkingAccess ? 'Verifying with Backend...' : 'Verify Exam Authorization'}</span>
            </button>
          </div>

          {examAccessTest && (
            <div
              className={`mt-4 rounded-lg p-4 text-xs sm:text-sm border ${
                examAccessTest.success
                  ? 'border-success/30 bg-success-soft text-success'
                  : 'border-danger/30 bg-danger-soft text-danger'
              }`}
            >
              <p className="font-semibold">{examAccessTest.message}</p>
              {examAccessTest.code && <p className="text-xs font-mono mt-1">Error Code: {examAccessTest.code}</p>}
            </div>
          )}
        </div>

        {/* Scheduled Examinations Area */}
        <div className="rounded-xl border border-line bg-white p-6 sm:p-8 shadow-panel">
          <div className="flex items-center justify-between pb-4 border-b border-line">
            <div>
              <h2 className="font-serif text-xl font-bold text-navy-950">Scheduled Examinations</h2>
              <p className="text-xs text-muted mt-0.5">Eligible tests based on your enrolled course and branch.</p>
            </div>
            <span className="text-xs font-semibold text-muted bg-surface px-2.5 py-1 rounded border border-line">
              Active Term
            </span>
          </div>

          <div className="mt-6 space-y-4">
            {isVerified && isApproved ? (
              loadingExams ? (
                <div className="py-8 text-center text-xs text-muted">
                  <RefreshCw size={18} className="animate-spin mx-auto mb-2 text-accent-600" />
                  Loading scheduled examinations...
                </div>
              ) : publishedExams.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {publishedExams.map((exam) => (
                    <div
                      key={exam._id}
                      className={`rounded-xl border p-5 transition shadow-sm ${
                        exam.isLive
                          ? 'border-emerald-300 bg-white hover:border-emerald-500'
                          : exam.isUpcoming
                          ? 'border-blue-200 bg-white hover:border-blue-400'
                          : 'border-line bg-surface/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        {exam.isLive ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-ping"></span>
                            Live Now
                          </span>
                        ) : exam.isUpcoming ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 bg-blue-100 px-2.5 py-0.5 rounded-full border border-blue-300">
                            <Clock size={12} />
                            Scheduled
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
                            Concluded
                          </span>
                        )}

                        <span className="text-xs text-muted flex items-center gap-1 font-medium">
                          <Clock size={12} /> {exam.durationMinutes} Mins
                        </span>
                      </div>

                      <h3 className="font-serif text-lg font-bold text-navy-950 mt-3">{exam.title}</h3>
                      <p className="text-xs text-muted mt-1">
                        Subject: <strong className="text-navy-900">{exam.subject}</strong> &bull; Total Marks:{' '}
                        <strong>{exam.totalMarks}</strong> &bull; Pass: <strong>{exam.passingMarks}</strong>
                        {exam.questionCount ? ` • ${exam.questionCount} Questions` : ''}
                      </p>

                      {exam.startTime && exam.endTime && (
                        <div className="mt-3 p-2.5 rounded-lg bg-surface/60 border border-line text-[11px] space-y-1">
                          <div className="flex items-center justify-between text-muted">
                            <span>Window Opens:</span>
                            <span className="font-semibold text-navy-950">
                              {new Date(exam.startTime).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-muted">
                            <span>Window Closes:</span>
                            <span className="font-semibold text-navy-950">
                              {new Date(exam.endTime).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between gap-2">
                        <span className="text-[11px] text-muted flex items-center gap-1">
                          <Calendar size={13} /> {exam.course} {exam.branch && `• ${exam.branch}`}
                        </span>

                        {exam.isLive ? (
                          <Link
                            to={`/student/exams/${exam._id}/instructions`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 shadow-sm transition"
                          >
                            <span>Enter Exam</span>
                            <ArrowRight size={13} />
                          </Link>
                        ) : exam.isUpcoming ? (
                          <Link
                            to={`/student/exams/${exam._id}/instructions`}
                            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                          >
                            <span>View Guidelines</span>
                          </Link>
                        ) : (
                          <span className="text-xs font-semibold text-muted bg-surface px-2.5 py-1 rounded">
                            Exam Ended
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-line bg-surface/50 p-8 text-center">
                  <Calendar size={32} className="mx-auto text-muted mb-2" />
                  <h3 className="font-serif text-base font-bold text-navy-950">No Examinations Currently Scheduled</h3>
                  <p className="mx-auto max-w-md text-xs text-muted mt-1">
                    College administrators have not scheduled or published any examinations for your academic term yet.
                    When an examination is published by the examination cell, it will appear here with instructions and schedule.
                  </p>
                </div>
              )
            ) : (
              <div className="rounded-lg border border-dashed border-line bg-surface/50 p-8 text-center">
                <BookOpen size={36} className="mx-auto text-muted mb-2" />
                <h3 className="font-serif text-base font-bold text-navy-950">Examination Modules Locked</h3>
                <p className="mx-auto max-w-md text-xs text-muted mt-1">
                  Examination question papers and answer submissions will be enabled once your account is verified and
                  approved by college administrators.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* EXAMINATION GUIDELINES & PROCTORING PREVIEW MODAL */}
        {selectedExamForPreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-2xl border border-line bg-white p-6 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-lg bg-navy-900 text-white">
                    <ShieldCheck size={18} />
                  </span>
                  <div>
                    <h3 className="font-serif text-base font-bold text-navy-950">
                      {selectedExamForPreview.title}
                    </h3>
                    <p className="text-xs text-muted">Subject: {selectedExamForPreview.subject}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedExamForPreview(null)}
                  className="text-muted hover:text-navy-950"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-surface text-center">
                  <div>
                    <span className="text-muted block text-[10px] uppercase">Duration</span>
                    <strong className="text-navy-950 text-sm">{selectedExamForPreview.durationMinutes} Mins</strong>
                  </div>
                  <div>
                    <span className="text-muted block text-[10px] uppercase">Total Marks</span>
                    <strong className="text-navy-950 text-sm">{selectedExamForPreview.totalMarks}</strong>
                  </div>
                  <div>
                    <span className="text-muted block text-[10px] uppercase">Pass Marks</span>
                    <strong className="text-emerald-700 text-sm">{selectedExamForPreview.passingMarks}</strong>
                  </div>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-navy-900 uppercase text-[11px] tracking-wider">
                    Official Candidate Instructions:
                  </h4>
                  <div className="p-3 rounded-lg border border-line bg-surface/50 text-slate-700 whitespace-pre-line text-xs font-mono">
                    {selectedExamForPreview.instructions || 'Standard college examination rules apply. No external aids.'}
                  </div>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle size={14} className="shrink-0" />
                    <span>Security & Anti-Cheating Protocol:</span>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    Full-screen lock, tab switching detection, and camera proctoring will activate upon launching the exam
                    engine (Phase 4). Ensure a stable environment before launching.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 pt-3 border-t border-line">
                <button
                  type="button"
                  onClick={() => setSelectedExamForPreview(null)}
                  className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-surface transition"
                >
                  Close
                </button>
                {selectedExamForPreview.isLive ? (
                  <Link
                    to={`/student/exams/${selectedExamForPreview._id}/instructions`}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                  >
                    Proceed to Instructions & Exam
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="rounded-lg bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 cursor-not-allowed"
                  >
                    Exam Window Not Open
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

