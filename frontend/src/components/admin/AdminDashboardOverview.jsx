import { useState, useEffect } from 'react';
import {
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Calendar,
  Plus,
  FileSpreadsheet,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { api } from '../../api/client.js';

export default function AdminDashboardOverview({ onNavigate, stats, onRefreshStats }) {
  const [examCounts, setExamCounts] = useState({ total: 0, scheduled: 0, ongoing: 0 });
  const [questionCount, setQuestionCount] = useState(0);

  useEffect(() => {
    // Load question & exam quick numbers
    api
      .get('/admin/questions?limit=1', { role: 'admin' })
      .then((res) => setQuestionCount(res.pagination?.total || 0))
      .catch(() => {});

    api
      .get('/admin/exams?limit=1', { role: 'admin' })
      .then((res) => {
        setExamCounts({
          total: res.counts?.all || 0,
          scheduled: res.counts?.scheduled || 0,
          ongoing: res.counts?.ongoing || 0,
        });
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-xl border border-line bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 p-6 sm:p-8 text-white shadow-panel">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-accent-300">
              <ShieldCheck size={14} /> Active Examination Cell
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold">
              Administrator Master Console
            </h2>
            <p className="max-w-xl text-xs sm:text-sm text-slate-300">
              Manage student registrations, maintain the question repository, assemble scheduled tests,
              and enforce examination integrity across academic departments.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('questions')}
              className="inline-flex items-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 text-xs font-semibold text-white transition"
            >
              <BookOpen size={15} />
              <span>Question Bank</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('exams')}
              className="inline-flex items-center gap-2 rounded-lg bg-accent-500 hover:bg-accent-600 px-4 py-2.5 text-xs font-semibold text-navy-950 transition font-bold"
            >
              <Calendar size={15} />
              <span>Exam Manager</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students */}
        <div
          onClick={() => onNavigate('students')}
          className="cursor-pointer rounded-xl border border-line bg-white p-5 shadow-panel hover:border-navy-900 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted uppercase tracking-wider">Students</span>
            <Users size={18} className="text-navy-900" />
          </div>
          <p className="mt-3 text-3xl font-serif font-bold text-navy-950">{stats?.totalStudents ?? '...'}</p>
          <div className="mt-2 flex items-center justify-between text-xs text-muted">
            <span>{stats?.approved ?? 0} Approved</span>
            <ArrowRight size={13} />
          </div>
        </div>

        {/* Pending Student Reviews */}
        <div
          onClick={() => onNavigate('students')}
          className="cursor-pointer rounded-xl border border-amber-200 bg-amber-50/60 p-5 shadow-panel hover:border-amber-400 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-900 uppercase tracking-wider">Pending Review</span>
            <Clock size={18} className="text-amber-800" />
          </div>
          <p className="mt-3 text-3xl font-serif font-bold text-amber-900">{stats?.pending ?? '...'}</p>
          <div className="mt-2 flex items-center justify-between text-xs text-amber-800">
            <span>Requires verification</span>
            <ArrowRight size={13} />
          </div>
        </div>

        {/* Questions in Bank */}
        <div
          onClick={() => onNavigate('questions')}
          className="cursor-pointer rounded-xl border border-line bg-white p-5 shadow-panel hover:border-accent-500 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted uppercase tracking-wider">Question Bank</span>
            <BookOpen size={18} className="text-accent-600" />
          </div>
          <p className="mt-3 text-3xl font-serif font-bold text-navy-950">{questionCount}</p>
          <div className="mt-2 flex items-center justify-between text-xs text-muted">
            <span>MCQ Items stored</span>
            <ArrowRight size={13} />
          </div>
        </div>

        {/* Active & Scheduled Exams */}
        <div
          onClick={() => onNavigate('exams')}
          className="cursor-pointer rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-panel hover:border-emerald-400 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-900 uppercase tracking-wider">Active Exams</span>
            <Calendar size={18} className="text-emerald-700" />
          </div>
          <p className="mt-3 text-3xl font-serif font-bold text-emerald-900">
            {examCounts.scheduled + examCounts.ongoing}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs text-emerald-800">
            <span>{examCounts.ongoing} Live &bull; {examCounts.scheduled} Scheduled</span>
            <ArrowRight size={13} />
          </div>
        </div>
      </div>

      {/* Quick Actions & Workflow Hub */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          onClick={() => onNavigate('questions')}
          className="cursor-pointer rounded-xl border border-line bg-white p-6 shadow-panel hover:shadow-md transition group"
        >
          <div className="flex items-center gap-3">
            <span className="p-3 rounded-xl bg-accent-50 text-accent-700 group-hover:bg-accent-600 group-hover:text-white transition">
              <FileSpreadsheet size={22} />
            </span>
            <div>
              <h3 className="font-serif text-base font-bold text-navy-950">Bulk Import Questions</h3>
              <p className="text-xs text-muted mt-0.5">Upload Excel (.xlsx) / CSV file</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 mt-3">
            Quickly load questions with validation for multiple options, answer keys, and difficulty levels.
          </p>
        </div>

        <div
          onClick={() => onNavigate('exams')}
          className="cursor-pointer rounded-xl border border-line bg-white p-6 shadow-panel hover:shadow-md transition group"
        >
          <div className="flex items-center gap-3">
            <span className="p-3 rounded-xl bg-navy-50 text-navy-900 group-hover:bg-navy-900 group-hover:text-white transition">
              <Calendar size={22} />
            </span>
            <div>
              <h3 className="font-serif text-base font-bold text-navy-950">Schedule New Exam</h3>
              <p className="text-xs text-muted mt-0.5">Set term schedule & timings</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 mt-3">
            Pick questions from the repository, configure passing marks, duration, and publish for students.
          </p>
        </div>

        <div
          onClick={() => onNavigate('students')}
          className="cursor-pointer rounded-xl border border-line bg-white p-6 shadow-panel hover:shadow-md transition group"
        >
          <div className="flex items-center gap-3">
            <span className="p-3 rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition">
              <Users size={22} />
            </span>
            <div>
              <h3 className="font-serif text-base font-bold text-navy-950">Review Student Accounts</h3>
              <p className="text-xs text-muted mt-0.5">{stats?.pending || 0} waiting for approval</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 mt-3">
            Verify academic roll numbers, check email confirmation, and grant access to examinations.
          </p>
        </div>
      </div>
    </div>
  );
}
