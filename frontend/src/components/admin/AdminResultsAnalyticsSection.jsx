import { useState, useEffect, useCallback } from 'react';
import {
  Award,
  Download,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  FileSpreadsheet,
  Eye,
  X,
  TrendingUp,
  BookOpen,
} from 'lucide-react';
import { api, ApiError } from '../../api/client.js';
import Button from '../ui/Button.jsx';

export default function AdminResultsAnalyticsSection({ showNotification }) {
  const [loading, setLoading] = useState(true);
  const [resultsData, setResultsData] = useState({
    analytics: {
      totalAttempts: 0,
      totalPassed: 0,
      totalFailed: 0,
      passPercentage: 0,
      averageMarks: 0,
      averagePercentage: 0,
    },
    results: [],
    exams: [],
  });

  // Filters state
  const [selectedExamId, setSelectedExamId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal inspection state
  const [inspectAttemptId, setInspectAttemptId] = useState(null);
  const [inspectDetail, setInspectDetail] = useState(null);
  const [loadingInspect, setLoadingInspect] = useState(false);

  // Fetch admin results & analytics
  const fetchResults = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedExamId && selectedExamId !== 'all') {
        params.append('examId', selectedExamId);
      }
      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }
      if (statusFilter && statusFilter !== 'all') {
        params.append('status', statusFilter);
      }

      const queryString = params.toString() ? `?${params.toString()}` : '';
      const res = await api.get(`/admin/results${queryString}`, { role: 'admin' });
      setResultsData({
        analytics: res.analytics || {
          totalAttempts: 0,
          totalPassed: 0,
          totalFailed: 0,
          passPercentage: 0,
          averageMarks: 0,
          averagePercentage: 0,
        },
        results: res.results || [],
        exams: res.exams || [],
      });
    } catch (err) {
      if (showNotification) {
        showNotification('error', err.message || 'Failed to load results and analytics.');
      }
    } finally {
      setLoading(false);
    }
  }, [selectedExamId, searchQuery, statusFilter, showNotification]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // Handle Export (Excel or CSV)
  const handleExport = async (format = 'xlsx') => {
    try {
      const token = localStorage.getItem('admin_token') || sessionStorage.getItem('admin_token');
      const params = new URLSearchParams({ format });
      if (selectedExamId && selectedExamId !== 'all') {
        params.append('examId', selectedExamId);
      }

      const response = await fetch(`/api/admin/results/export?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Export generation failed.');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `exam_results_${new Date().toISOString().slice(0, 10)}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      if (showNotification) {
        showNotification('success', `Export downloaded successfully (${format.toUpperCase()}).`);
      }
    } catch (err) {
      if (showNotification) {
        showNotification('error', err.message || 'Export failed.');
      }
    }
  };

  // Inspect student attempt details
  const handleInspectAttempt = async (attemptId) => {
    setInspectAttemptId(attemptId);
    setLoadingInspect(true);
    try {
      const res = await api.get(`/admin/results/${attemptId}/detail`, { role: 'admin' });
      setInspectDetail(res);
    } catch (err) {
      if (showNotification) {
        showNotification('error', err.message || 'Could not load attempt details.');
      }
      setInspectAttemptId(null);
    } finally {
      setLoadingInspect(false);
    }
  };

  const { analytics, results, exams } = resultsData;

  return (
    <div className="space-y-6">
      {/* Header with Title and Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-navy-950">
            Results & Academic Analytics
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Institutional examination evaluation metrics, score distributions, and official transcripts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchResults}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50 transition"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition shadow-xs"
          >
            <FileSpreadsheet size={14} />
            <span>Export Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50 transition shadow-xs"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Aggregate KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-line bg-white p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-muted block">Total Attempts</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-serif text-2xl font-bold text-navy-950">{analytics.totalAttempts}</span>
            <span className="p-2 rounded-lg bg-navy-50 text-navy-900">
              <BookOpen size={16} />
            </span>
          </div>
          <span className="text-[11px] text-muted block mt-1">Evaluated submissions</span>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 block">Candidates Passed</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-serif text-2xl font-bold text-emerald-700">{analytics.totalPassed}</span>
            <span className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <span className="text-[11px] text-emerald-700/80 block mt-1">
            {analytics.passPercentage}% qualifying rate
          </span>
        </div>

        <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-rose-800 block">Candidates Failed</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-serif text-2xl font-bold text-rose-700">{analytics.totalFailed}</span>
            <span className="p-2 rounded-lg bg-rose-100 text-rose-700">
              <XCircle size={16} />
            </span>
          </div>
          <span className="text-[11px] text-rose-700/80 block mt-1">Below minimum threshold</span>
        </div>

        <div className="rounded-xl border border-line bg-white p-4 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-muted block">Average Score</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-serif text-2xl font-bold text-accent-700">{analytics.averageMarks}</span>
            <span className="p-2 rounded-lg bg-accent-50 text-accent-700">
              <TrendingUp size={16} />
            </span>
          </div>
          <span className="text-[11px] text-muted block mt-1">
            {analytics.averagePercentage}% average percentage
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-xl border border-line bg-white p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          {/* Exam Selector */}
          <div className="w-full sm:w-64">
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs focus:border-navy-900 focus:outline-none"
            >
              <option value="all">All Examinations ({exams.length})</option>
              {exams.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.title} ({ex.subject})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="w-full sm:w-40">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs focus:border-navy-900 focus:outline-none"
            >
              <option value="all">All Outcomes</option>
              <option value="passed">Passed Only</option>
              <option value="failed">Failed Only</option>
            </select>
          </div>
        </div>

        {/* Student Search Box */}
        <div className="relative w-full md:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search student, roll no, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-line bg-white pl-9 pr-3 py-2 text-xs focus:border-navy-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Results Table */}
      <div className="rounded-2xl border border-line bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-muted">
            <RefreshCw size={24} className="animate-spin text-navy-900 mx-auto mb-2" />
            <span>Aggregating examination results and grade rosters...</span>
          </div>
        ) : results.length === 0 ? (
          <div className="py-16 text-center text-muted space-y-2">
            <Award size={36} className="mx-auto text-slate-300" />
            <h4 className="font-serif text-sm font-bold text-navy-950">No Candidate Attempts Found</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No examination attempts match your selected criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-surface/60 text-[11px] font-bold uppercase tracking-wider text-muted">
                  <th className="py-3 px-4 sm:px-6">Candidate Details</th>
                  <th className="py-3 px-4">Examination</th>
                  <th className="py-3 px-4">Score Secured</th>
                  <th className="py-3 px-4">Percentage</th>
                  <th className="py-3 px-4">Result</th>
                  <th className="py-3 px-4">Integrity</th>
                  <th className="py-3 px-4">Submitted At</th>
                  <th className="py-3 px-4 text-right sm:pr-6">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {results.map((att) => {
                  const isPassed = Boolean(att.isPassed);
                  return (
                    <tr key={att.attemptId} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 sm:px-6">
                        <div className="font-semibold text-navy-950">{att.studentName}</div>
                        <div className="text-[11px] text-muted">
                          Roll: <strong>{att.studentRollNumber}</strong> &bull; {att.studentBranch}
                        </div>
                        <div className="text-[10px] text-slate-400">{att.studentEmail}</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-navy-950">{att.examTitle}</div>
                        <div className="text-[11px] text-muted">Subject: {att.subject}</div>
                      </td>

                      <td className="py-3 px-4 font-semibold text-navy-950 whitespace-nowrap">
                        <span className="text-sm font-bold">{att.totalScore}</span>
                        <span className="text-slate-400 font-normal"> / {att.maxMarks}</span>
                      </td>

                      <td className="py-3 px-4 font-semibold text-accent-700 whitespace-nowrap">
                        {att.percentage}%
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            isPassed
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {isPassed ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                          <span>{isPassed ? 'PASSED' : 'FAILED'}</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {att.violationCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            <AlertTriangle size={11} />
                            <span>{att.violationCount} Violations</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            <ShieldCheck size={11} />
                            <span>Clean</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                        <div>{new Date(att.submittedAt).toLocaleDateString()}</div>
                        <div className="text-[10px] text-muted">
                          {att.submissionReason === 'auto_timeout' ? 'Auto-timeout' : 'Manual'}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right sm:pr-6 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleInspectAttempt(att.attemptId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-navy-900 hover:bg-slate-50 transition shadow-xs"
                        >
                          <Eye size={12} />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Candidate Attempt Detailed Inspection Modal */}
      {inspectAttemptId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl border border-line bg-white p-6 shadow-2xl my-8 max-h-[90vh] overflow-y-auto space-y-4">
            {loadingInspect || !inspectDetail ? (
              <div className="py-16 text-center text-xs text-muted">
                <RefreshCw size={24} className="animate-spin text-navy-900 mx-auto mb-2" />
                <span>Loading complete submission audit...</span>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between pb-3 border-b border-line">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-accent-700">
                      Official Exam Submission Audit
                    </span>
                    <h3 className="font-serif text-lg font-bold text-navy-950">
                      {inspectDetail.student?.name} &bull; {inspectDetail.exam?.title}
                    </h3>
                    <p className="text-xs text-muted">
                      Roll No: <strong>{inspectDetail.student?.rollNumber || 'N/A'}</strong> &bull; Email:{' '}
                      {inspectDetail.student?.email} &bull; Branch: {inspectDetail.student?.branch || 'N/A'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setInspectAttemptId(null);
                      setInspectDetail(null);
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-navy-950 hover:bg-slate-100 transition"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Score Summary Box */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-surface/60 border border-line text-xs">
                  <div>
                    <span className="text-muted block text-[10px] uppercase">Marks Secured</span>
                    <strong className="text-navy-950 text-sm font-bold">
                      {inspectDetail.attempt?.totalScore} / {inspectDetail.attempt?.maxMarks}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted block text-[10px] uppercase">Percentage</span>
                    <strong className="text-accent-700 text-sm font-bold">
                      {inspectDetail.attempt?.percentage}%
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted block text-[10px] uppercase">Status</span>
                    <strong
                      className={`text-sm font-bold ${
                        inspectDetail.attempt?.isPassed ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {inspectDetail.attempt?.isPassed ? 'PASSED' : 'FAILED'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted block text-[10px] uppercase">Correct / Total</span>
                    <strong className="text-navy-950 text-sm font-bold">
                      {inspectDetail.attempt?.correctCount} / {inspectDetail.attempt?.totalQuestions}
                    </strong>
                  </div>
                </div>

                {/* Proctoring Violations Log (if any) */}
                {inspectDetail.attempt?.violationLogs?.length > 0 && (
                  <div className="p-3 rounded-xl border border-amber-200 bg-amber-50 text-xs space-y-1.5">
                    <span className="font-bold text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle size={14} /> Security Proctoring Audit Trail (
                      {inspectDetail.attempt.violationLogs.length} Events)
                    </span>
                    <div className="max-h-24 overflow-y-auto space-y-1 text-[11px] text-amber-950">
                      {inspectDetail.attempt.violationLogs.map((log, idx) => (
                        <div key={idx} className="flex items-center justify-between border-b border-amber-200/50 pb-0.5">
                          <span>
                            Type: <strong>{log.type}</strong> {log.details ? `(${log.details})` : ''}
                          </span>
                          <span className="text-amber-800">{new Date(log.timestamp).toLocaleTimeString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Question-By-Question Inspection */}
                <div className="space-y-3 pt-2">
                  <h4 className="font-serif text-sm font-bold text-navy-950">
                    Question Paper & Candidate Answers Review
                  </h4>
                  <div className="divide-y divide-line max-h-72 overflow-y-auto space-y-4 pr-1">
                    {inspectDetail.questions?.map((q, idx) => (
                      <div key={idx} className="pt-3 first:pt-0 space-y-2 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-navy-950">
                            Q{idx + 1}. {q.questionText}
                          </span>
                          <span
                            className={`shrink-0 font-bold px-2 py-0.5 rounded text-[10px] ${
                              q.isCorrect
                                ? 'bg-emerald-100 text-emerald-800'
                                : q.isAnswered
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {q.isCorrect ? `+${q.marksObtained} Marks` : `${q.marksObtained} Marks`}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          {q.options?.map((opt, optIdx) => {
                            const isCorrect = optIdx === q.correctOptionIndex;
                            const isSelected = optIdx === q.selectedOptionIndex;
                            return (
                              <div
                                key={optIdx}
                                className={`p-2 rounded border flex items-center justify-between ${
                                  isCorrect && isSelected
                                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold'
                                    : isCorrect
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold'
                                    : isSelected
                                    ? 'border-rose-400 bg-rose-50 text-rose-950 font-semibold'
                                    : 'border-line bg-surface/40 text-slate-600'
                                }`}
                              >
                                <span>
                                  {String.fromCharCode(65 + optIdx)}. {opt}
                                </span>
                                {isCorrect && isSelected && (
                                  <span className="text-[9px] font-bold text-emerald-700">Correct Choice</span>
                                )}
                                {isCorrect && !isSelected && (
                                  <span className="text-[9px] font-bold text-emerald-700">Correct Answer</span>
                                )}
                                {!isCorrect && isSelected && (
                                  <span className="text-[9px] font-bold text-rose-700">Student Selected</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-line flex justify-end">
                  <Button
                    type="button"
                    onClick={() => {
                      setInspectAttemptId(null);
                      setInspectDetail(null);
                    }}
                    variant="outline"
                    size="sm"
                  >
                    Close Review
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
