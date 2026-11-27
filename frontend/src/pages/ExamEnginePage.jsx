import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Clock,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Send,
  RefreshCw,
  Award,
  AlertCircle,
  HelpCircle,
  Eye,
  X,
  Maximize2,
} from 'lucide-react';
import { api, ApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/ui/Button.jsx';

export default function ExamEnginePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { studentUser } = useAuth();

  // Exam Engine State
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersMap, setAnswersMap] = useState({}); // { [qId]: { selectedOptionIndex: number|null, markedForReview: boolean, visited: boolean } }
  const [deadline, setDeadline] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  // Status flags
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingAnswer, setSavingAnswer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  // Security & Proctoring
  const [violationCount, setViolationCount] = useState(0);
  const [warningMessage, setWarningMessage] = useState(null);
  const hasAutoSubmitted = useRef(false);

  // Start or resume examination attempt
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    api
      .post(`/exams/${id}/start`, {}, { role: 'student' })
      .then((res) => {
        if (!isMounted) return;
        setExam(res.exam);
        setQuestions(res.questions || []);
        setDeadline(new Date(res.deadline));
        setRemainingSeconds(res.remainingSeconds || 0);
        setViolationCount(res.violationCount || 0);

        // Populate saved answers map
        const initialMap = {};
        (res.questions || []).forEach((q, idx) => {
          initialMap[q._id] = {
            selectedOptionIndex: null,
            markedForReview: false,
            visited: idx === 0, // First question visited
          };
        });

        (res.savedAnswers || []).forEach((ans) => {
          if (initialMap[ans.questionId]) {
            initialMap[ans.questionId].selectedOptionIndex = ans.selectedOptionIndex;
            initialMap[ans.questionId].markedForReview = ans.markedForReview;
            initialMap[ans.questionId].visited = true;
          }
        });

        setAnswersMap(initialMap);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Could not start examination attempt.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Synchronized Countdown Timer based on server deadline
  useEffect(() => {
    if (!deadline || submissionResult) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const end = new Date(deadline).getTime();
      const diffSeconds = Math.max(0, Math.floor((end - now) / 1000));

      setRemainingSeconds(diffSeconds);

      if (diffSeconds <= 0 && !hasAutoSubmitted.current) {
        hasAutoSubmitted.current = true;
        clearInterval(interval);
        handleExecuteSubmit('auto_timeout');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [deadline, submissionResult]);

  // Proctoring: Tab Visibility and Window Blur Listeners
  useEffect(() => {
    if (!exam || submissionResult) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setViolationCount((c) => c + 1);
        setWarningMessage('Warning: Tab switch detected! All tab changes are logged in your exam record.');

        // Report to server
        api
          .post(
            `/exams/${id}/activity-log`,
            {
              type: 'tab_switch',
              details: 'Student navigated away from exam tab.',
            },
            { role: 'student' }
          )
          .catch(() => {});
      }
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setViolationCount((c) => c + 1);
        setWarningMessage('Warning: Fullscreen exited. Please remain in fullscreen during the test.');

        api
          .post(
            `/exams/${id}/activity-log`,
            {
              type: 'fullscreen_exit',
              details: 'Student exited fullscreen mode.',
            },
            { role: 'student' }
          )
          .catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [id, exam, submissionResult]);

  // Format seconds into HH:MM:SS
  const formatTimer = (totalSec) => {
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');

    if (hours > 0) {
      return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    }
    return `${pad(minutes)}:${pad(seconds)}`;
  };

  // Current Question Object
  const currentQuestion = questions[currentIndex] || null;
  const currentAnswer = currentQuestion ? answersMap[currentQuestion._id] : null;

  // Save Answer to Backend API
  const persistAnswer = async (qId, optionIdx, marked) => {
    try {
      setSavingAnswer(true);
      await api.post(
        `/exams/${id}/answer`,
        {
          questionId: qId,
          selectedOptionIndex: optionIdx,
          markedForReview: marked,
        },
        { role: 'student' }
      );
    } catch (err) {
      if (err instanceof ApiError && err.code === 'DEADLINE_EXPIRED') {
        alert('Examination deadline has expired. Your test has been submitted automatically.');
        handleExecuteSubmit('auto_timeout');
      }
    } finally {
      setSavingAnswer(false);
    }
  };

  // Select Option
  const handleSelectOption = (optIndex) => {
    if (!currentQuestion) return;
    const qId = currentQuestion._id;

    setAnswersMap((prev) => {
      const current = prev[qId] || {};
      const updated = {
        ...current,
        selectedOptionIndex: optIndex,
        visited: true,
      };
      persistAnswer(qId, optIndex, current.markedForReview);
      return { ...prev, [qId]: updated };
    });
  };

  // Clear Response
  const handleClearResponse = () => {
    if (!currentQuestion) return;
    const qId = currentQuestion._id;

    setAnswersMap((prev) => {
      const current = prev[qId] || {};
      const updated = {
        ...current,
        selectedOptionIndex: null,
        visited: true,
      };
      persistAnswer(qId, null, current.markedForReview);
      return { ...prev, [qId]: updated };
    });
  };

  // Toggle Mark for Review
  const handleToggleMarkForReview = () => {
    if (!currentQuestion) return;
    const qId = currentQuestion._id;

    setAnswersMap((prev) => {
      const current = prev[qId] || {};
      const newMarked = !current.markedForReview;
      const updated = {
        ...current,
        markedForReview: newMarked,
        visited: true,
      };
      persistAnswer(qId, current.selectedOptionIndex, newMarked);
      return { ...prev, [qId]: updated };
    });
  };

  // Save & Next
  const handleSaveAndNext = () => {
    if (currentIndex < questions.length - 1) {
      const nextIndex = currentIndex + 1;
      const nextQId = questions[nextIndex]._id;
      setAnswersMap((prev) => ({
        ...prev,
        [nextQId]: { ...(prev[nextQId] || {}), visited: true },
      }));
      setCurrentIndex(nextIndex);
    }
  };

  // Previous
  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  // Jump to specific question via palette
  const handleJumpToQuestion = (idx) => {
    if (idx >= 0 && idx < questions.length) {
      const qId = questions[idx]._id;
      setAnswersMap((prev) => ({
        ...prev,
        [qId]: { ...(prev[qId] || {}), visited: true },
      }));
      setCurrentIndex(idx);
    }
  };

  // Submit Examination
  const handleExecuteSubmit = async (reason = 'manual') => {
    setSubmitting(true);
    setIsSubmitModalOpen(false);

    try {
      const res = await api.post(`/exams/${id}/submit`, { reason }, { role: 'student' });
      setSubmissionResult(res.result);

      // Exit fullscreen if active
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (err) {
      alert(err.message || 'Failed to submit examination.');
    } finally {
      setSubmitting(false);
    }
  };

  // Palette Status Classifier
  const getPaletteStatus = (qId) => {
    const ans = answersMap[qId];
    if (!ans || !ans.visited) return 'not_visited';

    const hasAnswer = ans.selectedOptionIndex !== null && ans.selectedOptionIndex !== undefined;
    const isMarked = Boolean(ans.markedForReview);

    if (hasAnswer && isMarked) return 'answered_and_marked';
    if (hasAnswer) return 'answered';
    if (isMarked) return 'marked';
    return 'not_answered';
  };

  // Summary counts for palette & submission modal
  const answeredCount = Object.values(answersMap).filter(
    (a) => a.selectedOptionIndex !== null && a.selectedOptionIndex !== undefined
  ).length;

  const markedCount = Object.values(answersMap).filter((a) => a.markedForReview).length;
  const unansweredCount = questions.length - answeredCount;

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center p-4 text-white">
        <RefreshCw size={36} className="animate-spin text-accent-400 mb-3" />
        <h2 className="font-serif text-xl font-bold">Initializing Examination Session</h2>
        <p className="text-xs text-slate-300 mt-1">Preparing question paper, shuffling sequence & syncing timer...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center p-4 text-white">
        <div className="max-w-md w-full rounded-2xl border border-white/20 bg-white/10 p-8 text-center backdrop-blur-md shadow-2xl">
          <AlertCircle size={40} className="text-accent-400 mx-auto mb-3" />
          <h2 className="font-serif text-xl font-bold">Examination Session Message</h2>
          <p className="text-xs text-slate-300 mt-2">{error}</p>
          <div className="mt-6">
            <button
              type="button"
              onClick={() => navigate('/student/dashboard')}
              className="rounded-lg bg-accent-500 px-5 py-2.5 text-xs font-bold text-navy-950 hover:bg-accent-400 transition"
            >
              Return to Student Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 1. SUBMISSION SUCCESS RESULT VIEW
  if (submissionResult) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center p-4">
        <div className="max-w-xl w-full rounded-2xl border border-white/20 bg-white/10 p-8 text-center text-white backdrop-blur-md shadow-2xl space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/30">
            <CheckCircle2 size={36} />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-accent-300">Examination Completed</span>
            <h1 className="font-serif text-3xl font-bold mt-1">{exam?.title}</h1>
            <p className="text-xs text-slate-300 mt-1">Subject: {exam?.subject}</p>
          </div>

          {/* Result Score Card */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4 rounded-xl border border-white/10 bg-white/5 text-center">
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Total Questions</span>
              <span className="font-serif text-lg font-bold">{submissionResult.totalQuestions}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Attempted</span>
              <span className="font-serif text-lg font-bold text-accent-300">{submissionResult.answeredCount}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Marks Secured</span>
              <span className="font-serif text-lg font-bold text-emerald-400">
                {submissionResult.score} / {submissionResult.totalMarks}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Percentage</span>
              <span className="font-serif text-lg font-bold text-accent-300">
                {submissionResult.percentage !== undefined ? `${submissionResult.percentage}%` : 'N/A'}
              </span>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-xl border text-xs font-semibold ${
              submissionResult.isPassed
                ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-400/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            {submissionResult.isPassed
              ? `Congratulations! You qualified with ${submissionResult.score} marks (Cutoff: ${submissionResult.passingMarks}).`
              : `Minimum qualifying cutoff is ${submissionResult.passingMarks} marks. Your results have been officially recorded.`}
          </div>

          <div className="text-[11px] text-slate-400 space-y-1">
            <p>Submitted At: {new Date(submissionResult.submittedAt).toLocaleString()}</p>
            <p>Submission Mode: {submissionResult.submissionReason === 'auto_timeout' ? 'Auto-submitted upon timer expiration' : 'Manual student submission'}</p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <Button
              type="button"
              onClick={() => navigate(`/student/exams/${id}/result`)}
              size="md"
              className="flex-1 bg-accent-500 hover:bg-accent-400 text-navy-950 font-bold"
            >
              View Detailed Scorecard & Solutions
            </Button>
            <button
              type="button"
              onClick={() => navigate('/student/dashboard')}
              className="px-4 py-2 rounded-lg border border-white/20 bg-white/5 text-xs font-semibold text-white hover:bg-white/10 transition"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. LIVE EXAMINATION INTERFACE
  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans select-none">
      {/* Top Proctored Exam Header */}
      <header className="sticky top-0 z-40 bg-navy-950 text-white border-b border-line shadow-md px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-white/10 text-white">
              <ShieldCheck size={20} />
            </span>
            <div>
              <h1 className="font-serif text-base sm:text-lg font-bold leading-tight">{exam?.title}</h1>
              <p className="text-[11px] text-slate-300">
                Subject: <strong className="text-white">{exam?.subject}</strong> &bull; Candidate:{' '}
                <strong>{studentUser?.name}</strong> ({studentUser?.studentId || 'Student'})
              </p>
            </div>
          </div>

          {/* Central Synchronized Countdown Timer */}
          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg border font-mono font-bold text-sm sm:text-base transition ${
                remainingSeconds < 300
                  ? 'border-danger bg-danger-soft text-danger animate-pulse'
                  : 'border-white/20 bg-white/10 text-white'
              }`}
            >
              <Clock size={16} className={remainingSeconds < 300 ? 'text-danger' : 'text-accent-400'} />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>

            {/* Submit Button */}
            <button
              type="button"
              onClick={() => setIsSubmitModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition"
            >
              <Send size={13} />
              <span className="hidden sm:inline">Submit Examination</span>
              <span className="sm:hidden">Submit</span>
            </button>
          </div>
        </div>
      </header>

      {/* Warning Banner */}
      {warningMessage && (
        <div className="bg-amber-500 text-navy-950 px-4 py-2 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2 max-w-5xl mx-auto">
            <AlertTriangle size={16} className="shrink-0" />
            <span>{warningMessage}</span>
          </div>
          <button type="button" onClick={() => setWarningMessage(null)} className="text-lg font-bold px-2">
            &times;
          </button>
        </div>
      )}

      {/* Main Examination Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Active Question Workspace (3 cols) */}
        <div className="lg:col-span-3 space-y-4 flex flex-col justify-between">
          {currentQuestion ? (
            <div className="rounded-2xl border border-line bg-white p-6 sm:p-8 shadow-panel flex-1 flex flex-col justify-between">
              {/* Question Meta Header */}
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-line">
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-lg font-bold text-navy-950">
                      Question {currentIndex + 1} of {questions.length}
                    </span>
                    {currentQuestion.unit && (
                      <span className="text-[11px] text-muted bg-surface px-2 py-0.5 rounded border border-line">
                        {currentQuestion.unit}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                      +{currentQuestion.marks || 1} Marks
                    </span>
                    {currentQuestion.negativeMarks > 0 && (
                      <span className="font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        -{currentQuestion.negativeMarks} Negative
                      </span>
                    )}
                  </div>
                </div>

                {/* Question Statement */}
                <div className="py-6 text-sm sm:text-base font-medium text-navy-950 leading-relaxed">
                  {currentQuestion.questionText}
                </div>

                {/* Options List */}
                <div className="space-y-3">
                  {currentQuestion.options?.map((optionText, optIdx) => {
                    const isSelected = currentAnswer?.selectedOptionIndex === optIdx;
                    return (
                      <div
                        key={optIdx}
                        onClick={() => handleSelectOption(optIdx)}
                        className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition ${
                          isSelected
                            ? 'border-navy-900 bg-navy-50/80 shadow-sm text-navy-950'
                            : 'border-line bg-white hover:bg-surface/60 text-slate-800'
                        }`}
                      >
                        <div
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                            isSelected
                              ? 'bg-navy-900 text-white'
                              : 'bg-slate-100 text-slate-700 border border-line'
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </div>
                        <span className="text-xs sm:text-sm font-medium leading-relaxed pt-0.5">
                          {optionText}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Controls Bar */}
              <div className="pt-8 mt-6 border-t border-line flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevious}
                    disabled={currentIndex === 0}
                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-navy-950 hover:bg-surface disabled:opacity-40 transition"
                  >
                    <ChevronLeft size={14} />
                    <span>Previous</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearResponse}
                    disabled={currentAnswer?.selectedOptionIndex === null}
                    className="rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-danger hover:border-danger/40 disabled:opacity-40 transition"
                  >
                    Clear Response
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMarkForReview}
                    className={`inline-flex items-center gap-1 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                      currentAnswer?.markedForReview
                        ? 'border-purple-300 bg-purple-100 text-purple-900 font-bold'
                        : 'border-line bg-white text-purple-800 hover:bg-purple-50'
                    }`}
                  >
                    <Bookmark size={13} />
                    <span>{currentAnswer?.markedForReview ? 'Marked for Review' : 'Mark for Review'}</span>
                  </button>
                </div>

                <Button
                  type="button"
                  onClick={handleSaveAndNext}
                  size="sm"
                  disabled={currentIndex === questions.length - 1}
                  className="bg-navy-900 hover:bg-navy-800 text-white font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Save & Next</span>
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-24 text-center text-muted">No questions loaded.</div>
          )}
        </div>

        {/* Right Column: Question Palette & Navigation (1 col) */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-line bg-white p-5 shadow-panel space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h3 className="font-serif text-sm font-bold text-navy-950 uppercase tracking-wider">
                Question Palette
              </h3>
              <span className="text-[11px] text-muted font-medium">Total: {questions.length}</span>
            </div>

            {/* Palette Summary Legend */}
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[9px] font-bold">
                  ✓
                </span>
                <span className="text-muted">Answered ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded-full bg-rose-500 text-white flex items-center justify-center text-[9px] font-bold">
                  !
                </span>
                <span className="text-muted">Unanswered ({unansweredCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded-full bg-purple-600 text-white flex items-center justify-center text-[9px] font-bold">
                  ★
                </span>
                <span className="text-muted">Review ({markedCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[9px] font-bold">
                  —
                </span>
                <span className="text-muted">Not Visited</span>
              </div>
            </div>

            {/* Questions Grid Matrix */}
            <div className="pt-2 border-t border-line">
              <div className="grid grid-cols-5 gap-2 max-h-72 overflow-y-auto p-1">
                {questions.map((q, idx) => {
                  const status = getPaletteStatus(q._id);
                  const isCurrent = idx === currentIndex;

                  let badgeClasses = 'bg-slate-100 text-slate-600 border-line hover:bg-slate-200';
                  if (status === 'answered') {
                    badgeClasses = 'bg-emerald-600 text-white border-emerald-700 font-bold';
                  } else if (status === 'not_answered') {
                    badgeClasses = 'bg-rose-500 text-white border-rose-600 font-bold';
                  } else if (status === 'marked') {
                    badgeClasses = 'bg-purple-600 text-white border-purple-700 font-bold';
                  } else if (status === 'answered_and_marked') {
                    badgeClasses = 'bg-purple-700 text-white border-purple-900 ring-2 ring-emerald-400 font-bold';
                  }

                  return (
                    <button
                      key={q._id}
                      type="button"
                      onClick={() => handleJumpToQuestion(idx)}
                      className={`h-9 w-9 rounded-lg border text-xs flex items-center justify-center font-mono transition ${badgeClasses} ${
                        isCurrent ? 'ring-2 ring-navy-950 scale-105' : ''
                      }`}
                      title={`Go to Question ${idx + 1}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Proctoring Event Counter */}
            <div className="p-3 rounded-lg border border-line bg-surface/50 text-[11px] text-muted flex items-center justify-between">
              <span>Proctoring Flags:</span>
              <span
                className={`font-mono font-bold px-2 py-0.5 rounded ${
                  violationCount > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {violationCount} {violationCount === 1 ? 'event' : 'events'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* CONFIRMATION SUBMISSION MODAL */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <span className="p-2 rounded-xl bg-navy-900 text-white">
                <Send size={20} />
              </span>
              <div>
                <h3 className="font-serif text-lg font-bold text-navy-950">Confirm Final Submission</h3>
                <p className="text-xs text-muted">Review your attempt status before concluding.</p>
              </div>
            </div>

            {/* Stats Breakdown */}
            <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-surface border border-line text-center text-xs">
              <div>
                <span className="text-[10px] text-muted uppercase">Answered</span>
                <strong className="block text-emerald-700 text-sm mt-0.5">{answeredCount}</strong>
              </div>
              <div>
                <span className="text-[10px] text-muted uppercase">Unanswered</span>
                <strong className="block text-rose-700 text-sm mt-0.5">{unansweredCount}</strong>
              </div>
              <div>
                <span className="text-[10px] text-muted uppercase">For Review</span>
                <strong className="block text-purple-700 text-sm mt-0.5">{markedCount}</strong>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Once submitted, you will not be able to modify any responses or restart this examination. Are you sure you
              wish to submit now?
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-line">
              <button
                type="button"
                onClick={() => setIsSubmitModalOpen(false)}
                className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-surface transition"
              >
                Continue Test
              </button>
              <Button
                type="button"
                onClick={() => handleExecuteSubmit('manual')}
                disabled={submitting}
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                {submitting ? 'Submitting...' : 'Yes, Submit Now'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
