import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  XCircle,
  HelpCircle,
  AlertCircle,
  Clock,
  Calendar,
  ArrowLeft,
  Printer,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  BookOpen,
  ShieldCheck,
} from 'lucide-react';
import { api, ApiError } from '../api/client.js';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function StudentResultPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { studentUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resultData, setResultData] = useState(null);
  const [showQuestions, setShowQuestions] = useState(true);
  const [questionFilter, setQuestionFilter] = useState('all'); // 'all' | 'correct' | 'incorrect' | 'unanswered'

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');

    api
      .get(`/exams/${id}/result`, { role: 'student' })
      .then((res) => {
        if (!isMounted) return;
        setResultData(res);
      })
      .catch((err) => {
        if (!isMounted) return;
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Unable to fetch examination result.');
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <RefreshCw size={32} className="animate-spin text-navy-900 mb-3" />
        <h2 className="font-serif text-lg font-bold text-navy-950">Generating Official Result Card...</h2>
        <p className="text-xs text-muted mt-1">Retrieving server-evaluated marks and answer reviews.</p>
      </div>
    );
  }

  if (error || !resultData) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-6 rounded-2xl border border-line bg-white shadow-sm text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200 mb-4">
          <AlertCircle size={28} />
        </div>
        <h2 className="font-serif text-xl font-bold text-navy-950">Result Notice</h2>
        <p className="text-sm text-slate-600 mt-2">{error || 'Result record could not be loaded.'}</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            to="/student/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 transition"
          >
            <ArrowLeft size={14} />
            <span>Student Dashboard</span>
          </Link>
          <Link
            to="/student/results"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-100 transition"
          >
            <span>Result History</span>
          </Link>
        </div>
      </div>
    );
  }

  const { attempt, exam, questions } = resultData;
  const isPassed = Boolean(attempt.isPassed);

  // Filter questions according to student's selection
  const filteredQuestions = (questions || []).filter((q) => {
    if (questionFilter === 'correct') return q.isCorrect;
    if (questionFilter === 'incorrect') return q.isAnswered && !q.isCorrect;
    if (questionFilter === 'unanswered') return !q.isAnswered;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Header Breadcrumb and Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-line">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <Link to="/student/dashboard" className="hover:text-navy-900 flex items-center gap-1">
              <ArrowLeft size={13} /> Dashboard
            </Link>
            <span>/</span>
            <Link to="/student/results" className="hover:text-navy-900">
              Result History
            </Link>
            <span>/</span>
            <span className="text-navy-950 font-semibold">Official Result</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-navy-950">{exam?.title}</h1>
          <p className="text-xs text-muted mt-0.5">
            Subject: <strong className="text-navy-900">{exam?.subject}</strong> &bull; Candidate:{' '}
            <strong className="text-navy-900">{studentUser?.name}</strong> ({studentUser?.rollNumber || 'Student'})
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50 shadow-xs transition"
          >
            <Printer size={14} />
            <span>Print Report</span>
          </button>
          <Link
            to="/student/results"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800 shadow-xs transition"
          >
            <span>All Results</span>
          </Link>
        </div>
      </div>

      {/* Official Pass/Fail Outcome Banner */}
      <div
        className={`rounded-2xl p-6 sm:p-8 border shadow-sm ${
          isPassed
            ? 'border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50 to-white text-emerald-950'
            : 'border-rose-200 bg-gradient-to-r from-rose-50 via-amber-50 to-white text-rose-950'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl shrink-0 shadow-sm ${
                isPassed ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
              }`}
            >
              {isPassed ? <Award size={32} /> : <XCircle size={32} />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    isPassed
                      ? 'bg-emerald-200/80 text-emerald-900 font-bold'
                      : 'bg-rose-200/80 text-rose-900 font-bold'
                  }`}
                >
                  {isPassed ? 'Qualifying Status: PASSED' : 'Qualifying Status: FAILED'}
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  Passing Marks: {attempt.passingMarks}
                </span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-1.5">
                {isPassed ? 'Examination Successfully Qualified' : 'Did Not Meet Minimum Qualifying Cutoff'}
              </h2>
              <p className="text-xs text-slate-600 mt-1 max-w-xl">
                {isPassed
                  ? `Congratulations! You scored ${attempt.totalScore} marks (${attempt.percentage}%), satisfying the minimum required threshold of ${attempt.passingMarks} marks.`
                  : `Your score of ${attempt.totalScore} marks (${attempt.percentage}%) is below the qualifying threshold of ${attempt.passingMarks} marks. Review the answer explanations below for improvement.`}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 pt-4 sm:pt-0 sm:pl-6 shrink-0">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold block">
              Aggregate Score
            </span>
            <div className="font-serif text-3xl sm:text-4xl font-extrabold text-navy-950 mt-0.5">
              {attempt.totalScore}{' '}
              <span className="text-lg font-normal text-slate-400">/ {attempt.maxMarks}</span>
            </div>
            <div className="text-xs font-bold text-accent-700 mt-0.5">
              {attempt.percentage}% Percentage
            </div>
          </div>
        </div>
      </div>

      {/* KPI Evaluation Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Questions */}
        <div className="rounded-xl border border-line bg-white p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-muted block">Total Questions</span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="font-serif text-2xl font-bold text-navy-950">{attempt.totalQuestions}</span>
            <span className="p-2 rounded-lg bg-surface text-slate-600">
              <BookOpen size={16} />
            </span>
          </div>
          <span className="text-[11px] text-muted block mt-1">Full question paper</span>
        </div>

        {/* Correct Answers */}
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 block">Correct Answers</span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="font-serif text-2xl font-bold text-emerald-700">{attempt.correctCount}</span>
            <span className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <span className="text-[11px] text-emerald-700/80 block mt-1">Full marks credited</span>
        </div>

        {/* Incorrect Answers */}
        <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-rose-800 block">Incorrect Answers</span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="font-serif text-2xl font-bold text-rose-700">{attempt.incorrectCount}</span>
            <span className="p-2 rounded-lg bg-rose-100 text-rose-700">
              <XCircle size={16} />
            </span>
          </div>
          <span className="text-[11px] text-rose-700/80 block mt-1">Negative marks applied</span>
        </div>

        {/* Unanswered Questions */}
        <div className="rounded-xl border border-line bg-white p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-muted block">Unanswered</span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="font-serif text-2xl font-bold text-slate-700">{attempt.unansweredCount}</span>
            <span className="p-2 rounded-lg bg-surface text-slate-500">
              <HelpCircle size={16} />
            </span>
          </div>
          <span className="text-[11px] text-muted block mt-1">Zero score impact</span>
        </div>
      </div>

      {/* Submission Audit Metadata */}
      <div className="rounded-xl border border-line bg-surface/60 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs text-muted gap-2">
        <div className="flex items-center gap-2">
          <Clock size={14} className="text-navy-900" />
          <span>
            Submitted On: <strong>{new Date(attempt.submittedAt).toLocaleString()}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck size={14} className="text-emerald-700" />
          <span>
            Mode:{' '}
            <strong className="text-navy-900">
              {attempt.submissionReason === 'auto_timeout' ? 'Auto-Submitted (Timer Expiry)' : 'Manual Submission'}
            </strong>
          </span>
        </div>
      </div>

      {/* Question-By-Question Detailed Solutions Breakdown */}
      <div className="rounded-2xl border border-line bg-white shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface/30">
          <div>
            <h3 className="font-serif text-lg font-bold text-navy-950">Detailed Solutions & Response Analysis</h3>
            <p className="text-xs text-muted">
              Inspect your answers against the official key, mark allocations, and question explanations.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all', label: `All (${questions?.length || 0})` },
              { id: 'correct', label: `Correct (${attempt.correctCount})` },
              { id: 'incorrect', label: `Incorrect (${attempt.incorrectCount})` },
              { id: 'unanswered', label: `Skipped (${attempt.unansweredCount})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setQuestionFilter(f.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  questionFilter === f.id
                    ? 'bg-navy-900 text-white'
                    : 'border border-line bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Questions List */}
        <div className="divide-y divide-line p-4 sm:p-6 space-y-6">
          {filteredQuestions.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted">
              No questions found under the selected &quot;{questionFilter}&quot; filter.
            </div>
          ) : (
            filteredQuestions.map((q) => {
              const hasCandidateAnswered = q.isAnswered;
              const isCorrect = q.isCorrect;

              return (
                <div key={q.questionId} className="pt-6 first:pt-0 space-y-3">
                  {/* Question header row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-navy-100 text-navy-900 text-xs font-bold shrink-0 mt-0.5">
                        {q.questionNumber}
                      </span>
                      <h4 className="font-sans text-sm font-semibold text-navy-950 leading-relaxed">
                        {q.questionText}
                      </h4>
                    </div>

                    {/* Marks Tag */}
                    <div className="shrink-0 flex items-center gap-1.5">
                      {!hasCandidateAnswered ? (
                        <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          Unanswered (0 Marks)
                        </span>
                      ) : isCorrect ? (
                        <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                          +{q.marksObtained} Marks (Correct)
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-rose-800 bg-rose-100 px-2 py-0.5 rounded">
                          {q.marksObtained} Marks (Negative)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Options Matrix */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                    {q.options.map((opt, optIdx) => {
                      const isOfficialCorrect = optIdx === q.correctOptionIndex;
                      const isCandidateSelected = optIdx === q.selectedOptionIndex;

                      let cardStyle = 'border-line bg-surface/40 text-slate-700';
                      let badge = null;

                      if (isOfficialCorrect && isCandidateSelected) {
                        // Candidate chose correctly
                        cardStyle = 'border-emerald-400 bg-emerald-50 text-emerald-950 font-medium ring-1 ring-emerald-300';
                        badge = (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                            <CheckCircle2 size={11} /> Correct Choice
                          </span>
                        );
                      } else if (isOfficialCorrect && !isCandidateSelected) {
                        // Official correct answer that student didn't pick
                        cardStyle = 'border-emerald-300 bg-emerald-50/70 text-emerald-950 font-medium';
                        badge = (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                            <CheckCircle2 size={11} /> Official Correct Answer
                          </span>
                        );
                      } else if (!isOfficialCorrect && isCandidateSelected) {
                        // Candidate selected wrong option
                        cardStyle = 'border-rose-300 bg-rose-50 text-rose-950 font-medium ring-1 ring-rose-300';
                        badge = (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                            <XCircle size={11} /> Your Selected Answer
                          </span>
                        );
                      }

                      return (
                        <div
                          key={optIdx}
                          className={`p-3 rounded-lg border flex items-center justify-between gap-2 transition ${cardStyle}`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/80 border text-[10px] font-bold shrink-0">
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span>{opt}</span>
                          </div>
                          {badge}
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation Note */}
                  {q.explanation && (
                    <div className="p-3 rounded-lg bg-amber-50/50 border border-amber-200/60 text-xs text-amber-950 space-y-0.5">
                      <strong className="font-semibold block text-[11px] uppercase tracking-wider text-amber-900">
                        Explanation:
                      </strong>
                      <p className="text-slate-700">{q.explanation}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Footer Actions */}
      <div className="pt-4 flex items-center justify-between">
        <Link
          to="/student/results"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:text-navy-700 transition"
        >
          <ArrowLeft size={14} />
          <span>Back to All Completed Examinations</span>
        </Link>
        <Link
          to="/student/dashboard"
          className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 transition"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
