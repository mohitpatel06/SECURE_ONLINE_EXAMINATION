import { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  Plus,
  FileSpreadsheet,
  Download,
  Search,
  Filter,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  FileText,
  Upload,
} from 'lucide-react';
import { api, ApiError } from '../../api/client.js';
import Button from '../ui/Button.jsx';
import * as xlsx from 'xlsx';

export default function QuestionBankSection({ onNotify }) {
  const [questions, setQuestions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Modal States
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [deletingQuestion, setDeletingQuestion] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    subject: '',
    unit: '',
    difficulty: 'medium',
    marks: 1,
    negativeMarks: 0,
    questionText: '',
    options: ['', '', '', ''],
    correctOptionIndex: 0,
    explanation: '',
  });
  const [formError, setFormError] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Import State
  const [importFile, setImportFile] = useState(null);
  const [parsedRows, setParsedRows] = useState([]);
  const [importDefaultSubject, setImportDefaultSubject] = useState('');
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState(null);

  // Fetch Questions
  const fetchQuestions = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const queryParams = new URLSearchParams({
          page: String(page),
          limit: '10',
          search: searchQuery,
          subject: selectedSubject,
          difficulty: selectedDifficulty,
        });

        const res = await api.get(`/admin/questions?${queryParams.toString()}`, { role: 'admin' });
        setQuestions(res.questions || []);
        setPagination(res.pagination || { page: 1, limit: 10, total: 0, pages: 1 });
        setSubjects(res.subjects || []);
      } catch (err) {
        onNotify('error', err.message || 'Failed to fetch question bank.');
      } finally {
        setLoading(false);
      }
    },
    [searchQuery, selectedSubject, selectedDifficulty, onNotify]
  );

  useEffect(() => {
    fetchQuestions(1);
  }, [fetchQuestions]);

  // Open Create Form
  const handleOpenCreate = () => {
    setEditingQuestion(null);
    setFormData({
      subject: selectedSubject || (subjects.length > 0 ? subjects[0] : ''),
      unit: '',
      difficulty: 'medium',
      marks: 1,
      negativeMarks: 0,
      questionText: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0,
      explanation: '',
    });
    setFormError('');
    setIsFormModalOpen(true);
  };

  // Open Edit Form
  const handleOpenEdit = (q) => {
    setEditingQuestion(q);
    setFormData({
      subject: q.subject || '',
      unit: q.unit || '',
      difficulty: q.difficulty || 'medium',
      marks: q.marks || 1,
      negativeMarks: q.negativeMarks || 0,
      questionText: q.questionText || '',
      options: q.options?.length >= 2 ? [...q.options] : ['', '', '', ''],
      correctOptionIndex: q.correctOptionIndex ?? 0,
      explanation: q.explanation || '',
    });
    setFormError('');
    setIsFormModalOpen(true);
  };

  // Handle Form Input Changes
  const handleOptionChange = (idx, value) => {
    const newOptions = [...formData.options];
    newOptions[idx] = value;
    setFormData((prev) => ({ ...prev, options: newOptions }));
  };

  const handleAddOptionField = () => {
    if (formData.options.length < 6) {
      setFormData((prev) => ({ ...prev, options: [...prev.options, ''] }));
    }
  };

  const handleRemoveOptionField = (idx) => {
    if (formData.options.length > 2) {
      const newOptions = formData.options.filter((_, i) => i !== idx);
      const newCorrect =
        formData.correctOptionIndex >= newOptions.length
          ? newOptions.length - 1
          : formData.correctOptionIndex;
      setFormData((prev) => ({
        ...prev,
        options: newOptions,
        correctOptionIndex: newCorrect,
      }));
    }
  };

  // Save Question (Create / Update)
  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.questionText.trim()) {
      setFormError('Question text cannot be empty.');
      return;
    }

    if (!formData.subject.trim()) {
      setFormError('Please select or specify a subject.');
      return;
    }

    const filledOptions = formData.options.map((o) => o.trim());
    if (filledOptions.some((o) => o === '')) {
      setFormError('All option fields must have text.');
      return;
    }

    if (formData.correctOptionIndex < 0 || formData.correctOptionIndex >= filledOptions.length) {
      setFormError('Please select a valid correct option.');
      return;
    }

    setFormSubmitting(true);
    try {
      const payload = {
        questionText: formData.questionText.trim(),
        options: filledOptions,
        correctOptionIndex: Number(formData.correctOptionIndex),
        subject: formData.subject.trim(),
        unit: formData.unit.trim(),
        difficulty: formData.difficulty,
        marks: parseFloat(formData.marks) || 1,
        negativeMarks: parseFloat(formData.negativeMarks) || 0,
        explanation: formData.explanation.trim(),
      };

      if (editingQuestion) {
        await api.put(`/admin/questions/${editingQuestion._id}`, payload, { role: 'admin' });
        onNotify('success', 'Question updated successfully.');
      } else {
        await api.post('/admin/questions', payload, { role: 'admin' });
        onNotify('success', 'Question added to Question Bank.');
      }

      setIsFormModalOpen(false);
      fetchQuestions(pagination.page);
    } catch (err) {
      setFormError(err.message || 'Failed to save question.');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Delete Question
  const handleDeleteQuestion = async () => {
    if (!deletingQuestion) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/admin/questions/${deletingQuestion._id}`, { role: 'admin' });
      onNotify('success', 'Question deleted from Question Bank.');
      setDeletingQuestion(null);
      fetchQuestions(pagination.page);
    } catch (err) {
      onNotify('error', err.message || 'Could not delete question.');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Download Sample Excel Template
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        Question: 'Which protocol provides secure encrypted web communications?',
        'Option A': 'HTTP',
        'Option B': 'HTTPS',
        'Option C': 'FTP',
        'Option D': 'Telnet',
        'Correct Option': 'B',
        Subject: 'Computer Networks',
        Topic: 'Web Security',
        Difficulty: 'easy',
        Marks: 1,
        'Negative Marks': 0,
        Explanation: 'HTTPS uses TLS to encrypt HTTP communications.',
      },
      {
        Question: 'Which normal form eliminates partial functional dependencies?',
        'Option A': '1NF',
        'Option B': '2NF',
        'Option C': '3NF',
        'Option D': 'BCNF',
        'Correct Option': 'B',
        Subject: 'Database Management Systems',
        Topic: 'Normalization',
        Difficulty: 'medium',
        Marks: 2,
        'Negative Marks': 0.5,
        Explanation: 'Second Normal Form (2NF) enforces that all non-prime attributes are fully functionally dependent on candidate keys.',
      },
      {
        Question: 'What is the time complexity of binary search on a sorted array of size n?',
        'Option A': 'O(n)',
        'Option B': 'O(log n)',
        'Option C': 'O(n log n)',
        'Option D': 'O(1)',
        'Correct Option': 'B',
        Subject: 'Data Structures & Algorithms',
        Topic: 'Searching',
        Difficulty: 'easy',
        Marks: 1,
        'Negative Marks': 0,
        Explanation: 'Binary search halves the search space each step: O(log n).',
      },
    ];

    const worksheet = xlsx.utils.json_to_sheet(templateData);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Questions_Template');
    xlsx.writeFile(workbook, 'SOES_Question_Bank_Template.xlsx');
  };

  // File Upload & Client Parsing
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFile(file);
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = xlsx.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = xlsx.utils.sheet_to_json(ws, { defval: '' });
        setParsedRows(data);
      } catch (err) {
        onNotify('error', `Could not read file: ${err.message}`);
        setParsedRows([]);
      }
    };
    reader.readAsBinaryString(file);
  };

  // Submit Bulk Import
  const handleExecuteImport = async () => {
    if (!parsedRows.length) {
      onNotify('error', 'Please select a valid Excel or CSV file with question rows.');
      return;
    }

    setImportLoading(true);
    setImportResult(null);

    try {
      const res = await api.post(
        '/admin/questions/import',
        {
          questions: parsedRows,
          defaultSubject: importDefaultSubject.trim(),
        },
        { role: 'admin' }
      );

      setImportResult(res);
      onNotify('success', `Import complete: ${res.successCount} questions imported.`);
      fetchQuestions(1);
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setImportResult(err.details);
      }
      onNotify('error', err.message || 'Bulk import failed.');
    } finally {
      setImportLoading(false);
    }
  };

  const getDifficultyBadge = (difficulty) => {
    switch (difficulty) {
      case 'easy':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'hard':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-xl border border-line bg-white p-6 shadow-panel">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-navy-900 text-white">
              <BookOpen size={20} />
            </span>
            <h2 className="font-serif text-2xl font-bold text-navy-950">Question Bank Repository</h2>
          </div>
          <p className="text-xs text-muted mt-1">
            Create, categorize, import via Excel, and manage multiple-choice questions for examination assembly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-100 transition"
            title="Download formatted sample Excel sheet"
          >
            <Download size={14} />
            <span>Sample Excel</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setImportFile(null);
              setParsedRows([]);
              setImportResult(null);
              setIsImportModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-accent-300 bg-accent-50 px-3.5 py-2 text-xs font-semibold text-accent-800 hover:bg-accent-100 transition"
          >
            <FileSpreadsheet size={15} />
            <span>Bulk Import (Excel/CSV)</span>
          </button>

          <Button
            type="button"
            onClick={handleOpenCreate}
            size="sm"
            className="inline-flex items-center gap-1.5 bg-navy-900 hover:bg-navy-800 text-white font-semibold"
          >
            <Plus size={16} />
            <span>New Question</span>
          </Button>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="rounded-xl border border-line bg-white p-4 shadow-panel">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative md:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search question text, subject, or topic..."
              className="w-full rounded-lg border border-line bg-surface/50 pl-9 pr-3 py-2 text-xs sm:text-sm text-navy-950 placeholder-muted outline-none focus:border-navy-900 focus:bg-white"
            />
          </div>

          {/* Subject Filter */}
          <div>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface/50 px-3 py-2 text-xs sm:text-sm text-navy-950 outline-none focus:border-navy-900 focus:bg-white"
            >
              <option value="">All Subjects</option>
              {subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty Filter */}
          <div className="flex gap-2">
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface/50 px-3 py-2 text-xs sm:text-sm text-navy-950 outline-none focus:border-navy-900 focus:bg-white"
            >
              <option value="">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedSubject('');
                setSelectedDifficulty('');
              }}
              title="Reset Filters"
              className="rounded-lg border border-line px-3 text-muted hover:text-navy-900 hover:bg-surface transition"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Questions List */}
      <div className="rounded-xl border border-line bg-white shadow-panel overflow-hidden">
        <div className="border-b border-line px-6 py-4 flex items-center justify-between bg-surface/30">
          <div className="flex items-center gap-2">
            <h3 className="font-serif text-base font-bold text-navy-950">Questions Inventory</h3>
            <span className="rounded-full bg-navy-100 px-2.5 py-0.5 text-[11px] font-semibold text-navy-900">
              {pagination.total} Total
            </span>
          </div>
          <span className="text-xs text-muted">
            Page {pagination.page} of {pagination.pages}
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-muted">
            <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-navy-900" />
            <p className="text-xs">Loading questions...</p>
          </div>
        ) : questions.length === 0 ? (
          <div className="py-16 text-center text-muted">
            <BookOpen size={36} className="mx-auto mb-2 text-slate-300" />
            <h4 className="font-serif text-base font-bold text-navy-950">No Questions Found</h4>
            <p className="max-w-md mx-auto text-xs mt-1">
              {searchQuery || selectedSubject || selectedDifficulty
                ? 'No questions matched your current filter criteria. Try clearing search filters.'
                : 'Your Question Bank is currently empty. Click "New Question" or "Bulk Import" to add questions.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {questions.map((q, idx) => (
              <div key={q._id} className="p-6 hover:bg-surface/30 transition">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-navy-900 bg-navy-50 px-2 py-0.5 rounded border border-navy-200">
                        {q.subject}
                      </span>
                      {q.unit && (
                        <span className="text-xs text-muted bg-surface px-2 py-0.5 rounded border border-line">
                          {q.unit}
                        </span>
                      )}
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border uppercase tracking-wider ${getDifficultyBadge(
                          q.difficulty
                        )}`}
                      >
                        {q.difficulty}
                      </span>
                      <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                        {q.negativeMarks > 0 && ` (-${q.negativeMarks})`}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-navy-950 pt-1">
                      <span className="text-muted mr-1.5 font-mono">
                        #{(pagination.page - 1) * pagination.limit + idx + 1}.
                      </span>
                      {q.questionText}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 self-end sm:self-start">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(q)}
                      className="p-1.5 rounded text-muted hover:text-navy-900 hover:bg-slate-100 transition"
                      title="Edit Question"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingQuestion(q)}
                      className="p-1.5 rounded text-muted hover:text-danger hover:bg-danger-soft transition"
                      title="Delete Question"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Options Grid */}
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {q.options?.map((opt, oIdx) => {
                    const isCorrect = oIdx === q.correctOptionIndex;
                    return (
                      <div
                        key={oIdx}
                        className={`flex items-start gap-2 p-2.5 rounded-lg border transition ${
                          isCorrect
                            ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950 font-medium'
                            : 'border-line bg-surface/50 text-slate-700'
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                            isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <span className="break-words flex-1">{opt}</span>
                        {isCorrect && (
                          <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider">
                            Correct
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <div className="mt-2 text-xs text-muted italic flex items-center gap-1">
                    <HelpCircle size={12} className="shrink-0 text-accent-600" />
                    <span>Explanation: {q.explanation}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pagination Bar */}
        {pagination.pages > 1 && (
          <div className="border-t border-line px-6 py-4 flex items-center justify-between bg-surface/20">
            <span className="text-xs text-muted">
              Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} entries
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchQuestions(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="p-1.5 rounded-md border border-line bg-white text-muted hover:text-navy-950 disabled:opacity-40 transition"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs font-semibold px-2">
                {pagination.page} / {pagination.pages}
              </span>
              <button
                type="button"
                onClick={() => fetchQuestions(pagination.page + 1)}
                disabled={pagination.page >= pagination.pages}
                className="p-1.5 rounded-md border border-line bg-white text-muted hover:text-navy-950 disabled:opacity-40 transition"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CREATE / EDIT QUESTION MODAL */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-2xl border border-line bg-white p-6 sm:p-8 shadow-2xl my-8">
            <button
              type="button"
              onClick={() => setIsFormModalOpen(false)}
              className="absolute right-4 top-4 text-muted hover:text-navy-950"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2.5 pb-4 border-b border-line">
              <span className="p-2 rounded-lg bg-navy-900 text-white">
                <Edit3 size={18} />
              </span>
              <div>
                <h3 className="font-serif text-lg font-bold text-navy-950">
                  {editingQuestion ? 'Edit MCQ Question' : 'Add New MCQ Question'}
                </h3>
                <p className="text-xs text-muted">Configure question details, options, and correct answer key.</p>
              </div>
            </div>

            {formError && (
              <div className="mt-4 rounded-lg border border-danger/40 bg-danger-soft p-3 text-xs text-danger flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveQuestion} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Subject */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-navy-900 mb-1">
                    Subject <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData((p) => ({ ...p, subject: e.target.value }))}
                    placeholder="e.g. Computer Networks, DBMS"
                    className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                    required
                  />
                </div>

                {/* Topic / Unit */}
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Topic / Unit</label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={(e) => setFormData((p) => ({ ...p, unit: e.target.value }))}
                    placeholder="e.g. Unit 3, Transport"
                    className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {/* Difficulty */}
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Difficulty</label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) => setFormData((p) => ({ ...p, difficulty: e.target.value }))}
                    className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900 bg-white"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                {/* Marks */}
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Marks</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={formData.marks}
                    onChange={(e) => setFormData((p) => ({ ...p, marks: e.target.value }))}
                    className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                    required
                  />
                </div>

                {/* Negative Marks */}
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Negative Marks</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    value={formData.negativeMarks}
                    onChange={(e) => setFormData((p) => ({ ...p, negativeMarks: e.target.value }))}
                    className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                  />
                </div>
              </div>

              {/* Question Text */}
              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">
                  Question Text <span className="text-danger">*</span>
                </label>
                <textarea
                  rows={3}
                  value={formData.questionText}
                  onChange={(e) => setFormData((p) => ({ ...p, questionText: e.target.value }))}
                  placeholder="Type the full question statement clearly..."
                  className="w-full rounded-md border border-line p-3 text-xs sm:text-sm outline-none focus:border-navy-900"
                  required
                />
              </div>

              {/* Options Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-navy-900">
                    Answer Options (Select the correct option key):
                  </label>
                  {formData.options.length < 6 && (
                    <button
                      type="button"
                      onClick={handleAddOptionField}
                      className="text-[11px] font-semibold text-navy-900 hover:underline"
                    >
                      + Add Option
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {formData.options.map((opt, idx) => {
                    const isChecked = formData.correctOptionIndex === idx;
                    return (
                      <div
                        key={idx}
                        className={`flex items-center gap-2 p-2 rounded-lg border ${
                          isChecked ? 'border-emerald-400 bg-emerald-50/50' : 'border-line bg-surface/30'
                        }`}
                      >
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name="correctOption"
                            checked={isChecked}
                            onChange={() => setFormData((p) => ({ ...p, correctOptionIndex: idx }))}
                            className="accent-emerald-600 h-4 w-4"
                          />
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                              isChecked ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {String.fromCharCode(65 + idx)}
                          </span>
                        </label>

                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => handleOptionChange(idx, e.target.value)}
                          placeholder={`Option ${String.fromCharCode(65 + idx)} text`}
                          className="flex-1 rounded border border-line bg-white px-2.5 py-1.5 text-xs sm:text-sm outline-none focus:border-navy-900"
                          required
                        />

                        {formData.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveOptionField(idx)}
                            className="p-1 text-muted hover:text-danger"
                            title="Remove this option"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Explanation */}
              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">
                  Explanation / Solution Note (Optional)
                </label>
                <input
                  type="text"
                  value={formData.explanation}
                  onChange={(e) => setFormData((p) => ({ ...p, explanation: e.target.value }))}
                  placeholder="Will only be visible after exam grading & review..."
                  className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                />
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-line">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-surface transition"
                >
                  Cancel
                </button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={formSubmitting}
                  className="bg-navy-900 hover:bg-navy-800 text-white font-semibold"
                >
                  {formSubmitting
                    ? 'Saving...'
                    : editingQuestion
                    ? 'Update Question'
                    : 'Save Question to Bank'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BULK EXCEL/CSV IMPORT MODAL */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-3xl rounded-2xl border border-line bg-white p-6 sm:p-8 shadow-2xl my-8">
            <button
              type="button"
              onClick={() => setIsImportModalOpen(false)}
              className="absolute right-4 top-4 text-muted hover:text-navy-950"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2.5 pb-4 border-b border-line">
              <span className="p-2 rounded-lg bg-accent-600 text-white">
                <FileSpreadsheet size={20} />
              </span>
              <div>
                <h3 className="font-serif text-lg font-bold text-navy-950">Bulk Import Questions from Spreadsheet</h3>
                <p className="text-xs text-muted">Upload an Excel (.xlsx / .xls) or CSV file with MCQ questions.</p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {/* File Uploader */}
              <div className="rounded-xl border-2 border-dashed border-accent-300 bg-accent-50/40 p-6 text-center hover:bg-accent-50/70 transition">
                <Upload size={32} className="mx-auto text-accent-700 mb-2" />
                <p className="text-xs sm:text-sm font-semibold text-navy-950">
                  Select or drag & drop your Excel or CSV file
                </p>
                <p className="text-[11px] text-muted mt-1">Supports columns: Question, Option A, Option B, Option C, Option D, Correct Option, Subject, Difficulty, Marks</p>

                <div className="mt-4 flex items-center justify-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-md bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 transition">
                    <FileText size={14} />
                    <span>Browse File</span>
                    <input
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-surface transition"
                  >
                    <Download size={13} />
                    <span>Download Blank Template</span>
                  </button>
                </div>

                {importFile && (
                  <p className="text-xs font-semibold text-navy-900 mt-3">
                    Selected File: <span className="underline">{importFile.name}</span> ({parsedRows.length} rows found)
                  </p>
                )}
              </div>

              {/* Default Subject Fallback */}
              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">
                  Default Subject (Used if row leaves Subject blank)
                </label>
                <input
                  type="text"
                  value={importDefaultSubject}
                  onChange={(e) => setImportDefaultSubject(e.target.value)}
                  placeholder="e.g. Computer Networks"
                  className="w-full rounded-md border border-line px-3 py-2 text-xs sm:text-sm outline-none focus:border-navy-900"
                />
              </div>

              {/* Preview First 3 Rows */}
              {parsedRows.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-2">
                    Data Preview (First {Math.min(3, parsedRows.length)} rows)
                  </h4>
                  <div className="overflow-x-auto rounded-lg border border-line bg-surface/30">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-surface border-b border-line text-muted">
                        <tr>
                          <th className="p-2">#</th>
                          <th className="p-2">Question</th>
                          <th className="p-2">Opt A</th>
                          <th className="p-2">Opt B</th>
                          <th className="p-2">Correct</th>
                          <th className="p-2">Subject</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {parsedRows.slice(0, 3).map((r, i) => (
                          <tr key={i}>
                            <td className="p-2 font-mono">{i + 1}</td>
                            <td className="p-2 font-medium text-navy-950 max-w-xs truncate">
                              {r.Question || r.questionText}
                            </td>
                            <td className="p-2 truncate">{r['Option A'] || r.optionA}</td>
                            <td className="p-2 truncate">{r['Option B'] || r.optionB}</td>
                            <td className="p-2 font-bold text-emerald-700">
                              {r['Correct Option'] || r.correctAnswer}
                            </td>
                            <td className="p-2">{r.Subject || r.subject || importDefaultSubject || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Results & Errors Banner */}
              {importResult && (
                <div
                  className={`rounded-lg p-4 text-xs border ${
                    importResult.failureCount === 0
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-amber-300 bg-amber-50 text-amber-900'
                  }`}
                >
                  <p className="font-bold">
                    {importResult.message || `Import Finished: ${importResult.successCount} succeeded.`}
                  </p>
                  {importResult.errors?.length > 0 && (
                    <div className="mt-2 max-h-32 overflow-y-auto space-y-1 text-[11px] font-mono">
                      <p className="font-bold text-danger">Row Errors:</p>
                      {importResult.errors.map((err, ei) => (
                        <p key={ei} className="text-danger">
                          &bull; Row {err.row}: {err.error}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Import Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-line">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-surface transition"
                >
                  Close
                </button>
                <Button
                  type="button"
                  onClick={handleExecuteImport}
                  disabled={importLoading || !parsedRows.length}
                  size="sm"
                  className="bg-navy-900 hover:bg-navy-800 text-white font-semibold"
                >
                  {importLoading ? 'Validating & Importing...' : `Import ${parsedRows.length} Questions`}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-danger">
              <span className="p-2 rounded-lg bg-danger-soft">
                <Trash2 size={20} />
              </span>
              <h3 className="font-serif text-lg font-bold">Confirm Question Deletion</h3>
            </div>

            <p className="mt-3 text-xs text-muted">
              Are you sure you want to permanently delete this question from the Question Bank?
            </p>

            <div className="mt-3 rounded-lg border border-line bg-surface/50 p-3 text-xs font-medium text-navy-950">
              "{deletingQuestion.questionText}"
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingQuestion(null)}
                className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-surface transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteQuestion}
                disabled={deleteLoading}
                className="rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 transition"
              >
                {deleteLoading ? 'Deleting...' : 'Delete Question'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
