import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RefreshCw,
  Search,
  BookOpen,
  ArrowLeft,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { api, ApiError } from '../api/client.js';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function StudentResultHistoryPage() {
  const { studentUser } = useAuth();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchResults = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/exams/my-results', { role: 'student' });
      setResults(res.results || []);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to retrieve examination results.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, []);

  const filteredResults = results.filter((r) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      r.examTitle?.toLowerCase().includes(q) ||
      r.subject?.toLowerCase().includes(q) ||
      r.course?.toLowerCase().includes(q)
    );
  });

  // Calculate student performance metrics
  const totalCompleted = results.length;
  const passedCount = results.filter((r) => r.isPassed).length;
  const failedCount = totalCompleted - passedCount;
  const averagePercentage =
    totalCompleted > 0
      ? (results.reduce((sum, r) => sum + (r.percentage || 0), 0) / totalCompleted).toFixed(1)
      : '0.0';

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-line">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <Link to="/student/dashboard" className="hover:text-navy-900 flex items-center gap-1">
              <ArrowLeft size={13} /> Dashboard
            </Link>
            <span>/</span>
            <span className="text-navy-950 font-semibold">Result History</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-navy-950">
            My Examination Results & Transcript
          </h1>
          <p className="text-xs text-muted mt-0.5">
            Verified academic performance records for candidate{' '}
            <strong className="text-navy-900">{studentUser?.name}</strong> ({studentUser?.rollNumber || 'Student'})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchResults}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50 transition"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh Records</span>
          </button>
          <Link
            to="/student/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800 transition shadow-xs"
          >
            <span>Active Exams</span>
          </Link>
        </div>
      </div>

      {/* Aggregate Student Performance KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-line bg-white p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-muted block">Total Completed</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-serif text-2xl font-bold text-navy-950">{totalCompleted}</span>
            <span className="p-2 rounded-lg bg-navy-50 text-navy-900">
              <BookOpen size={16} />
            </span>
          </div>
          <span className="text-[11px] text-muted block mt-1">Examinations submitted</span>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 block">Exams Qualified</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-serif text-2xl font-bold text-emerald-700">{passedCount}</span>
            <span className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <span className="text-[11px] text-emerald-700/80 block mt-1">Cutoff met</span>
        </div>

        <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-rose-800 block">Not Qualified</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-serif text-2xl font-bold text-rose-700">{failedCount}</span>
            <span className="p-2 rounded-lg bg-rose-100 text-rose-700">
              <XCircle size={16} />
            </span>
          </div>
          <span className="text-[11px] text-rose-700/80 block mt-1">Below passing score</span>
        </div>

        <div className="rounded-xl border border-line bg-white p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-muted block">Average Score</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-serif text-2xl font-bold text-accent-700">{averagePercentage}%</span>
            <span className="p-2 rounded-lg bg-accent-50 text-accent-700">
              <TrendingUp size={16} />
            </span>
          </div>
          <span className="text-[11px] text-muted block mt-1">Cumulative percentage</span>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search by exam title or subject..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-line bg-white pl-9 pr-3 py-2 text-xs focus:border-navy-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Main Results Table / List */}
      <div className="rounded-2xl border border-line bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-muted">
            <RefreshCw size={24} className="animate-spin text-navy-900 mx-auto mb-2" />
            <span>Loading examination transcript records...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-rose-600 bg-rose-50/50">
            {error}
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="py-16 text-center text-muted space-y-3">
            <Award size={40} className="mx-auto text-slate-300" />
            <h3 className="font-serif text-base font-bold text-navy-950">No Examination Records Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {searchQuery
                ? 'No examination results match your search keywords.'
                : 'You have not submitted any examinations yet. When an examination is completed, your official scorecard and solutions analysis will appear here.'}
            </p>
            <div className="pt-2">
              <Link
                to="/student/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 transition"
              >
                <span>View Scheduled Examinations</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-surface/60 text-[11px] font-bold uppercase tracking-wider text-muted">
                  <th className="py-3.5 px-4 sm:px-6">Examination & Subject</th>
                  <th className="py-3.5 px-4">Term / Course</th>
                  <th className="py-3.5 px-4">Submitted Date</th>
                  <th className="py-3.5 px-4">Marks Obtained</th>
                  <th className="py-3.5 px-4">Percentage</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right sm:pr-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredResults.map((r) => {
                  const isPassed = Boolean(r.isPassed);
                  return (
                    <tr key={r.attemptId} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="font-semibold text-navy-950 text-sm">{r.examTitle}</div>
                        <div className="text-[11px] text-muted flex items-center gap-1.5 mt-0.5">
                          <span>Subject: {r.subject}</span>
                          <span>&bull;</span>
                          <span>{r.durationMinutes} Mins</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600">
                        <div>{r.course || 'Undergraduate'}</div>
                        <div className="text-[10px] text-muted">
                          {r.branch ? `${r.branch} • ` : ''}
                          {r.semester || ''}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={13} className="text-muted" />
                          <span>{new Date(r.submittedAt).toLocaleDateString()}</span>
                        </div>
                        <div className="text-[10px] text-muted">
                          {new Date(r.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-navy-950 whitespace-nowrap">
                        <span className="text-sm font-bold">{r.totalScore}</span>
                        <span className="text-slate-400 font-normal"> / {r.maxMarks}</span>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-accent-700 whitespace-nowrap">
                        {r.percentage}%
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            isPassed
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {isPassed ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                          <span>{isPassed ? 'PASSED' : 'FAILED'}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right sm:pr-6 whitespace-nowrap">
                        <Link
                          to={`/student/exams/${r.examId}/result`}
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50 transition shadow-xs"
                        >
                          <span>View Scorecard</span>
                          <ChevronRight size={13} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
