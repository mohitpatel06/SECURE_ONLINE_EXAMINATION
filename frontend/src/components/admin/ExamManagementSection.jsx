import { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  X,
  Edit3,
  Trash2,
  Search,
  BookOpen,
  Award,
  ChevronRight,
  Send,
  Ban,
  FileCheck,
  GraduationCap,
  ListFilter,
  Check,
} from 'lucide-react';
import { api, ApiError } from '../../api/client.js';
import Button from '../ui/Button.jsx';

export default function ExamManagementSection({ onNotify }) {
  const [exams, setExams] = useState([]);
  const [counts, setCounts] = useState({ all: 0, draft: 0, scheduled: 0, ongoing: 0, completed: 0, cancelled: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [activeStatus, setActiveStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Available Questions for Picker
  const [availableQuestions, setAvailableQuestions] = useState([]);
  const [questionSubjects, setQuestionSubjects] = useState([]);
  const [pickerSubject, setPickerSubject] = useState('');
  const [pickerSearch, setPickerSearch] = useState('');
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // Modal States
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [submittingExam, setSubmittingExam] = useState(false);
  const [formError, setFormError] = useState('');
  const [viewingExam, setViewingExam] = useState(null);
  const [deletingExam, setDeletingExam] = useState(null);

  // Form State
  const [examForm, setExamForm] = useState({
    title: '',
    subject: '',
    description: '',
    instructions: '',
    course: 'B.Tech',
    branch: '',
    semester: '',
    durationMinutes: 60,
    passingMarks: 0,
    startTime: '',
    endTime: '',
    selectedQuestionIds: [],
  });

  // Fetch Exams
  const fetchExams = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const queryParams = new URLSearchParams({
          page: String(page),
          limit: '10',
          search: searchQuery,
          status: activeStatus === 'all' ? '' : activeStatus,
        });

        const res = await api.get(`/admin/exams?${queryParams.toString()}`, { role: 'admin' });
        setExams(res.exams || []);
        setCounts(res.counts || { all: 0, draft: 0, scheduled: 0, ongoing: 0, completed: 0, cancelled: 0 });
        setPagination(res.pagination || { page: 1, limit: 10, total: 0, pages: 1 });
      } catch (err) {
        onNotify('error', err.message || 'Failed to fetch examinations.');
      } finally {
        setLoading(false);
      }
    },
    [searchQuery, activeStatus, onNotify]
  );

  useEffect(() => {
    fetchExams(1);
  }, [fetchExams]);

  // Fetch Available Questions for Selection
  const loadAvailableQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    try {
      const res = await api.get('/admin/questions?limit=100', { role: 'admin' });
      setAvailableQuestions(res.questions || []);
      setQuestionSubjects(res.subjects || []);
    } catch {
      // Ignore background errors
    } finally {
      setLoadingQuestions(false);
    }
  }, []);

  // Format Date for datetime-local input
  const toLocalInputString = (dateVal) => {
    if (!dateVal) return '';
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  // Open Create Exam Modal
  const handleOpenCreateExam = () => {
    loadAvailableQuestions();
    setEditingExam(null);

    // Default dates: tomorrow at 10:00 AM to 12:00 PM
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);

    const tomorrowEnd = new Date(tomorrow);
    tomorrowEnd.setHours(12, 0, 0, 0);

    setExamForm({
      title: '',
      subject: '',
      description: '',
      instructions: '1. Tab switching and multiple windows are strictly proctored.\n2. Ensure a stable internet connection.\n3. Submit before the scheduled end time.',
      course: 'B.Tech',
      branch: '',
      semester: '',
      durationMinutes: 60,
      passingMarks: 0,
      startTime: toLocalInputString(tomorrow),
      endTime: toLocalInputString(tomorrowEnd),
      selectedQuestionIds: [],
    });
    setFormError('');
    setIsExamModalOpen(true);
  };

  // Open Edit Exam Modal
  const handleOpenEditExam = (exam) => {
    loadAvailableQuestions();
    setEditingExam(exam);

    const questionIds = (exam.questions || []).map((q) => (typeof q === 'object' ? q._id : q));

    setExamForm({
      title: exam.title || '',
      subject: exam.subject || '',
      description: exam.description || '',
      instructions: exam.instructions || '',
      course: exam.course || 'B.Tech',
      branch: exam.branch || '',
      semester: exam.semester || '',
      durationMinutes: exam.durationMinutes || 60,
      passingMarks: exam.passingMarks || 0,
      startTime: toLocalInputString(exam.startTime),
      endTime: toLocalInputString(exam.endTime),
      selectedQuestionIds: questionIds,
    });
    setFormError('');
    setIsExamModalOpen(true);
  };

  // Toggle Question Selection
  const toggleQuestionSelection = (qId) => {
    setExamForm((prev) => {
      const exists = prev.selectedQuestionIds.includes(qId);
      const newSelection = exists
        ? prev.selectedQuestionIds.filter((id) => id !== qId)
        : [...prev.selectedQuestionIds, qId];

      // Auto-recalculate recommended passing marks (40% of selected questions marks)
      const selectedObjs = availableQuestions.filter((q) => newSelection.includes(q._id));
      const totalMarks = selectedObjs.reduce((sum, q) => sum + (q.marks || 1), 0);
      const recPass = Math.round(totalMarks * 0.4);

      return {
        ...prev,
        selectedQuestionIds: newSelection,
        passingMarks: prev.passingMarks === 0 ? recPass : prev.passingMarks,
      };
    });
  };

  // Select / Deselect All Filtered Questions
  const handleSelectAllFiltered = (filteredQuestions) => {
    const filteredIds = filteredQuestions.map((q) => q._id);
    const allSelected = filteredIds.every((id) => examForm.selectedQuestionIds.includes(id));

    if (allSelected) {
      setExamForm((prev) => ({
        ...prev,
        selectedQuestionIds: prev.selectedQuestionIds.filter((id) => !filteredIds.includes(id)),
      }));
    } else {
      setExamForm((prev) => ({
        ...prev,
        selectedQuestionIds: Array.from(new Set([...prev.selectedQuestionIds, ...filteredIds])),
      }));
    }
  };

  // Calculated Total Marks for currently selected questions in form
  const formSelectedTotalMarks = availableQuestions
    .filter((q) => examForm.selectedQuestionIds.includes(q._id))
    .reduce((sum, q) => sum + (q.marks || 1), 0);

  // Save Exam (Create / Update)
  const handleSaveExam = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!examForm.title.trim()) {
      setFormError('Exam title is required.');
      return;
    }

    if (!examForm.subject.trim()) {
      setFormError('Subject is required.');
      return;
    }

    if (examForm.selectedQuestionIds.length === 0) {
      setFormError('Please select at least 1 question from the Question Bank.');
      return;
    }

    if (!examForm.startTime || !examForm.endTime) {
      setFormError('Both start date/time and end date/time are required.');
      return;
    }

    const startD = new Date(examForm.startTime);
    const endD = new Date(examForm.endTime);

    if (endD <= startD) {
      setFormError('End date/time must be strictly after start date/time.');
      return;
    }

    setSubmittingExam(true);
    try {
      const payload = {
        title: examForm.title.trim(),
        subject: examForm.subject.trim(),
        description: examForm.description.trim(),
        instructions: examForm.instructions.trim(),
        course: examForm.course.trim(),
        branch: examForm.branch.trim(),
        semester: examForm.semester.trim(),
        durationMinutes: parseInt(examForm.durationMinutes, 10) || 60,
        passingMarks: parseFloat(examForm.passingMarks) || Math.round(formSelectedTotalMarks * 0.4),
        startTime: startD.toISOString(),
        endTime: endD.toISOString(),
        questions: examForm.selectedQuestionIds,
      };

      if (editingExam) {
        await api.put(`/admin/exams/${editingExam._id}`, payload, { role: 'admin' });
        onNotify('success', `Exam "${payload.title}" updated successfully.`);
      } else {
        await api.post('/admin/exams', payload, { role: 'admin' });
        onNotify('success', `Exam draft "${payload.title}" created successfully.`);
      }

      setIsExamModalOpen(false);
      fetchExams(pagination.page);
    } catch (err) {
      setFormError(err.message || 'Failed to save examination.');
    } finally {
      setSubmittingExam(false);
    }
  };

  // Publish Exam
  const handlePublishExam = async (exam) => {
    try {
      const res = await api.patch(`/admin/exams/${exam._id}/publish`, {}, { role: 'admin' });
      onNotify('success', res.message || `Exam "${exam.title}" published!`);
      fetchExams(pagination.page);
    } catch (err) {
      onNotify('error', err.message || 'Failed to publish examination.');
    }
  };

  // Cancel Exam
  const handleCancelExam = async (exam) => {
    try {
      const res = await api.patch(`/admin/exams/${exam._id}/cancel`, {}, { role: 'admin' });
      onNotify('success', res.message || `Exam "${exam.title}" has been cancelled.`);
      fetchExams(pagination.page);
    } catch (err) {
      onNotify('error', err.message || 'Failed to cancel examination.');
    }
  };

  // Delete Exam
  const handleDeleteExam = async () => {
    if (!deletingExam) return;
    try {
      await api.delete(`/admin/exams/${deletingExam._id}`, { role: 'admin' });
      onNotify('success', `Exam "${deletingExam.title}" deleted.`);
      setDeletingExam(null);
      fetchExams(pagination.page);
    } catch (err) {
      onNotify('error', err.message || 'Failed to delete examination.');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'ongoing':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-ping"></span>
            Ongoing / Live
          </span>
        );
      case 'scheduled':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 border border-blue-300 px-2.5 py-0.5 text-xs font-bold text-blue-800">
            <Clock size={12} />
            Scheduled
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 border border-purple-300 px-2.5 py-0.5 text-xs font-semibold text-purple-800">
            <CheckCircle2 size={12} />
            Completed
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 border border-rose-300 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
            <Ban size={12} />
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-300 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            Draft
          </span>
        );
    }
  };

  // Filter available questions inside picker modal
  const filteredPickerQuestions = availableQuestions.filter((q) => {
    const matchesSubject = !pickerSubject || q.subject === pickerSubject;
    const matchesSearch =
      !pickerSearch ||
      q.questionText.toLowerCase().includes(pickerSearch.toLowerCase()) ||
      (q.unit && q.unit.toLowerCase().includes(pickerSearch.toLowerCase()));
    return matchesSubject && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-xl border border-line bg-white p-6 shadow-panel">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-navy-900 text-white">
              <Calendar size={20} />
            </span>
            <h2 className="font-serif text-2xl font-bold text-navy-950">Examination Management</h2>
          </div>
          <p className="text-xs text-muted mt-1">
            Assemble, schedule, publish, and supervise college examinations assembled from the Question Bank.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleOpenCreateExam}
          size="sm"
          className="inline-flex items-center gap-1.5 bg-navy-900 hover:bg-navy-800 text-white font-semibold"
        >
          <Plus size={16} />
          <span>Create Examination</span>
        </Button>
      </div>

      {/* Status Counters Tab Strip */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-2">
        {[
          { key: 'all', label: 'All Exams', count: counts.all },
          { key: 'scheduled', label: 'Scheduled', count: counts.scheduled },
          { key: 'ongoing', label: 'Live Now', count: counts.ongoing },
          { key: 'draft', label: 'Drafts', count: counts.draft },
          { key: 'completed', label: 'Completed', count: counts.completed },
          { key: 'cancelled', label: 'Cancelled', count: counts.cancelled },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveStatus(tab.key)}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeStatus === tab.key
                ? 'bg-navy-900 text-white shadow-sm'
                : 'text-muted hover:text-navy-950 hover:bg-surface'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                activeStatus === tab.key ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="rounded-xl border border-line bg-white p-4 shadow-panel">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exams by title, subject, course, or branch..."
            className="w-full rounded-lg border border-line bg-surface/50 pl-9 pr-3 py-2 text-xs sm:text-sm text-navy-950 placeholder-muted outline-none focus:border-navy-900 focus:bg-white"
          />
        </div>
      </div>

      {/* Examinations List */}
      <div className="rounded-xl border border-line bg-white shadow-panel overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-muted">
            <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-navy-900" />
            <p className="text-xs">Loading examinations...</p>
          </div>
        ) : exams.length === 0 ? (
          <div className="py-16 text-center text-muted">
            <Calendar size={36} className="mx-auto mb-2 text-slate-300" />
            <h4 className="font-serif text-base font-bold text-navy-950">No Examinations Found</h4>
            <p className="max-w-md mx-auto text-xs mt-1">
              {searchQuery || activeStatus !== 'all'
                ? 'No exams match your current filters. Try switching tabs or clearing search.'
                : 'No examinations have been created yet. Click "Create Examination" to assemble an exam.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {exams.map((exam) => (
              <div key={exam._id} className="p-6 hover:bg-surface/30 transition">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {getStatusBadge(exam.status)}
                      <span className="text-xs font-bold text-navy-900 bg-navy-50 px-2 py-0.5 rounded border border-navy-200">
                        {exam.subject}
                      </span>
                      {exam.course && (
                        <span className="text-xs text-muted bg-surface px-2 py-0.5 rounded border border-line">
                          {exam.course} {exam.branch && `• ${exam.branch}`} {exam.semester && `• ${exam.semester}`}
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif text-lg font-bold text-navy-950">{exam.title}</h3>
                    {exam.description && <p className="text-xs text-muted">{exam.description}</p>}

                    {/* Stats Pill Row */}
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 pt-1">
                      <span className="flex items-center gap-1 font-medium">
                        <Clock size={13} className="text-muted" /> {exam.durationMinutes} Minutes
                      </span>
                      <span className="flex items-center gap-1 font-medium">
                        <BookOpen size={13} className="text-muted" /> {exam.questions?.length || 0} Questions
                      </span>
                      <span className="flex items-center gap-1 font-medium">
                        <Award size={13} className="text-muted" /> {exam.totalMarks} Marks (Pass: {exam.passingMarks})
                      </span>
                    </div>

                    {/* Schedule Timing */}
                    {exam.startTime && exam.endTime && (
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted pt-1">
                        <span>
                          <strong>Starts:</strong> {new Date(exam.startTime).toLocaleString()}
                        </span>
                        <span>&bull;</span>
                        <span>
                          <strong>Ends:</strong> {new Date(exam.endTime).toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 self-start">
                    {/* Publish / Schedule Button */}
                    {!exam.isPublished && exam.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => handlePublishExam(exam)}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                      >
                        <Send size={13} />
                        <span>Publish</span>
                      </button>
                    )}

                    {/* Cancel Button */}
                    {exam.isPublished && exam.status !== 'completed' && exam.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => handleCancelExam(exam)}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                        title="Cancel this exam"
                      >
                        <Ban size={13} />
                        <span>Cancel</span>
                      </button>
                    )}

                    {/* Edit Button */}
                    {exam.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => handleOpenEditExam(exam)}
                        className="p-1.5 rounded border border-line bg-white text-muted hover:text-navy-950 hover:bg-surface transition"
                        title="Edit Examination"
                      >
                        <Edit3 size={15} />
                      </button>
                    )}

                    {/* Delete Button (Draft/Cancelled) */}
                    {(exam.status === 'draft' || exam.status === 'cancelled') && (
                      <button
                        type="button"
                        onClick={() => setDeletingExam(exam)}
                        className="p-1.5 rounded border border-line bg-white text-muted hover:text-danger hover:bg-danger-soft transition"
                        title="Delete Examination"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CREATE / EDIT EXAM MODAL */}
      {isExamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-4xl rounded-2xl border border-line bg-white p-6 sm:p-8 shadow-2xl my-8">
            <button
              type="button"
              onClick={() => setIsExamModalOpen(false)}
              className="absolute right-4 top-4 text-muted hover:text-navy-950"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2.5 pb-4 border-b border-line">
              <span className="p-2 rounded-lg bg-navy-900 text-white">
                <Calendar size={18} />
              </span>
              <div>
                <h3 className="font-serif text-lg font-bold text-navy-950">
                  {editingExam ? 'Edit Examination' : 'Assemble & Schedule Examination'}
                </h3>
                <p className="text-xs text-muted">
                  Configure exam schedule, target student eligibility, and select questions from the repository.
                </p>
              </div>
            </div>

            {formError && (
              <div className="mt-4 rounded-lg border border-danger/40 bg-danger-soft p-3 text-xs text-danger flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveExam} className="mt-5 space-y-6">
              {/* Basic Exam Meta */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-navy-950 uppercase tracking-wider">1. Examination Details</h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-navy-900 mb-1">
                      Exam Title <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      value={examForm.title}
                      onChange={(e) => setExamForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. End Semester Examination - Spring 2026"
                      className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-navy-900 mb-1">
                      Subject <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      value={examForm.subject}
                      onChange={(e) => setExamForm((p) => ({ ...p, subject: e.target.value }))}
                      placeholder="e.g. Computer Networks, DBMS"
                      className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                      required
                    />
                  </div>
                </div>

                {/* Target Audience */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-navy-900 mb-1">Course</label>
                    <input
                      type="text"
                      value={examForm.course}
                      onChange={(e) => setExamForm((p) => ({ ...p, course: e.target.value }))}
                      placeholder="e.g. B.Tech, MCA"
                      className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-navy-900 mb-1">Branch (Leave blank for all)</label>
                    <input
                      type="text"
                      value={examForm.branch}
                      onChange={(e) => setExamForm((p) => ({ ...p, branch: e.target.value }))}
                      placeholder="e.g. Computer Science & Engineering"
                      className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-navy-900 mb-1">Semester / Term</label>
                    <input
                      type="text"
                      value={examForm.semester}
                      onChange={(e) => setExamForm((p) => ({ ...p, semester: e.target.value }))}
                      placeholder="e.g. Semester 6"
                      className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                    />
                  </div>
                </div>
              </div>

              {/* Timing & Scheduling */}
              <div className="space-y-4 pt-4 border-t border-line">
                <h4 className="text-xs font-bold text-navy-950 uppercase tracking-wider">2. Schedule & Duration</h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-navy-900 mb-1">Duration (Minutes) *</label>
                    <input
                      type="number"
                      min="1"
                      value={examForm.durationMinutes}
                      onChange={(e) => setExamForm((p) => ({ ...p, durationMinutes: e.target.value }))}
                      className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-navy-900 mb-1">Start Date & Time *</label>
                    <input
                      type="datetime-local"
                      value={examForm.startTime}
                      onChange={(e) => setExamForm((p) => ({ ...p, startTime: e.target.value }))}
                      className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-navy-900 mb-1">End Date & Time *</label>
                    <input
                      type="datetime-local"
                      value={examForm.endTime}
                      onChange={(e) => setExamForm((p) => ({ ...p, endTime: e.target.value }))}
                      className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Candidate Instructions</label>
                  <textarea
                    rows={2}
                    value={examForm.instructions}
                    onChange={(e) => setExamForm((p) => ({ ...p, instructions: e.target.value }))}
                    placeholder="General examination guidelines displayed before student starts..."
                    className="w-full rounded-md border border-line p-2.5 text-xs sm:text-sm outline-none focus:border-navy-900"
                  />
                </div>
              </div>

              {/* Question Selection Picker */}
              <div className="space-y-3 pt-4 border-t border-line">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-navy-950 uppercase tracking-wider">
                      3. Select Questions from Bank
                    </h4>
                    <p className="text-xs text-muted">
                      Selected: <strong>{examForm.selectedQuestionIds.length}</strong> questions &bull; Total Marks:{' '}
                      <strong>{formSelectedTotalMarks}</strong>
                    </p>
                  </div>

                  {/* Filter Picker */}
                  <div className="flex items-center gap-2">
                    <select
                      value={pickerSubject}
                      onChange={(e) => setPickerSubject(e.target.value)}
                      className="rounded border border-line px-2 py-1 text-xs outline-none focus:border-navy-900"
                    >
                      <option value="">All Subjects</option>
                      {questionSubjects.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleSelectAllFiltered(filteredPickerQuestions)}
                      className="rounded border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-navy-900 hover:bg-slate-200 transition"
                    >
                      Toggle All ({filteredPickerQuestions.length})
                    </button>
                  </div>
                </div>

                {/* Question List Picker Box */}
                <div className="max-h-60 overflow-y-auto rounded-lg border border-line divide-y divide-line bg-surface/20 p-1">
                  {loadingQuestions ? (
                    <div className="py-8 text-center text-xs text-muted">Loading questions...</div>
                  ) : filteredPickerQuestions.length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted">
                      No questions found. Add questions in the Question Bank first.
                    </div>
                  ) : (
                    filteredPickerQuestions.map((q) => {
                      const isSelected = examForm.selectedQuestionIds.includes(q._id);
                      return (
                        <div
                          key={q._id}
                          onClick={() => toggleQuestionSelection(q._id)}
                          className={`flex items-start gap-3 p-3 cursor-pointer rounded-md transition ${
                            isSelected ? 'bg-navy-50/80 border-l-4 border-navy-900' : 'hover:bg-white'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="mt-1 h-4 w-4 rounded accent-navy-900 pointer-events-none"
                          />
                          <div className="flex-1 text-xs">
                            <div className="flex items-center gap-2 text-[10px] text-muted mb-1">
                              <span className="font-bold text-navy-900 bg-white px-1.5 py-0.5 rounded border border-line">
                                {q.subject}
                              </span>
                              <span className="uppercase font-semibold">{q.difficulty}</span>
                              <span>&bull;</span>
                              <span>
                                {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                              </span>
                            </div>
                            <p className="font-medium text-navy-950">{q.questionText}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Passing Marks input */}
                <div className="flex items-center gap-4 pt-2">
                  <label className="text-xs font-semibold text-navy-900">Passing Marks:</label>
                  <input
                    type="number"
                    min="1"
                    max={formSelectedTotalMarks || 100}
                    value={examForm.passingMarks}
                    onChange={(e) => setExamForm((p) => ({ ...p, passingMarks: e.target.value }))}
                    className="w-24 rounded border border-line px-2 py-1 text-xs outline-none focus:border-navy-900 font-semibold"
                  />
                  <span className="text-[11px] text-muted">
                    (Recommended: {Math.round(formSelectedTotalMarks * 0.4)} marks)
                  </span>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-line">
                <button
                  type="button"
                  onClick={() => setIsExamModalOpen(false)}
                  className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-surface transition"
                >
                  Cancel
                </button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submittingExam}
                  className="bg-navy-900 hover:bg-navy-800 text-white font-semibold"
                >
                  {submittingExam ? 'Saving...' : editingExam ? 'Update Examination' : 'Save Examination Draft'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-danger">
              <span className="p-2 rounded-lg bg-danger-soft">
                <Trash2 size={20} />
              </span>
              <h3 className="font-serif text-lg font-bold">Confirm Exam Deletion</h3>
            </div>

            <p className="mt-3 text-xs text-muted">
              Are you sure you want to delete the examination <strong>"{deletingExam.title}"</strong>? This action
              cannot be undone.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingExam(null)}
                className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-surface transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteExam}
                className="rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition"
              >
                Delete Exam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
