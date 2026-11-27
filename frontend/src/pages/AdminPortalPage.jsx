import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  BookOpen,
  Calendar,
  LayoutDashboard,
  LogOut,
  AlertCircle,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle2,
  Award,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/ui/Button.jsx';
import { api, ApiError } from '../api/client.js';

import AdminDashboardOverview from '../components/admin/AdminDashboardOverview.jsx';
import StudentManagementSection from '../components/admin/StudentManagementSection.jsx';
import QuestionBankSection from '../components/admin/QuestionBankSection.jsx';
import ExamManagementSection from '../components/admin/ExamManagementSection.jsx';
import AdminResultsAnalyticsSection from '../components/admin/AdminResultsAnalyticsSection.jsx';

export default function AdminPortalPage() {
  const { adminUser, isAdmin, isAdminLoading, login, logout } = useAuth();

  // Navigation tab state: 'dashboard' | 'students' | 'questions' | 'exams' | 'results'
  const [activeSection, setActiveSection] = useState('dashboard');

  // Admin login credentials state
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Global Admin notification alert
  const [notification, setNotification] = useState(null);

  // Statistics for Dashboard overview
  const [stats, setStats] = useState(null);

  const fetchStats = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await api.get('/admin/stats', { role: 'admin' });
      setStats(res.stats || null);
    } catch {
      // Ignore background stats errors
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      fetchStats();
    }
  }, [isAdmin, fetchStats]);

  const showNotification = useCallback((type, text) => {
    setNotification({ type, text });
    setTimeout(() => {
      setNotification((curr) => (curr?.text === text ? null : curr));
    }, 6000);
  }, []);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');

    if (!adminEmail.trim() || !adminPassword) {
      setLoginError('Please provide both administrator email and password.');
      return;
    }

    setIsLoggingIn(true);
    try {
      await login({ email: adminEmail, password: adminPassword, expectedRole: 'admin' });
    } catch (err) {
      if (err instanceof ApiError) {
        setLoginError(err.message);
      } else {
        setLoginError('Could not reach backend authentication server.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (isAdminLoading) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col justify-center items-center text-slate-300">
        <RefreshCw size={28} className="animate-spin text-accent-400 mb-3" />
        <p className="text-xs">Authenticating administrator portal...</p>
      </div>
    );
  }

  // 1. If not authenticated as administrator, show the protected admin login screen
  if (!isAdmin || !adminUser) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white shadow-inner">
            <ShieldCheck size={32} />
          </div>
          <h2 className="mt-4 text-center font-serif text-3xl font-bold tracking-tight text-white">
            Administrator Gateway
          </h2>
          <p className="mt-2 text-center text-xs sm:text-sm text-slate-300">
            Protected workspace for Examination Cell, Question Bank & Exam Scheduling.
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="rounded-xl border border-white/10 bg-white/5 p-6 sm:p-8 backdrop-blur-md shadow-2xl">
            {loginError && (
              <div className="mb-6 flex items-start gap-2.5 rounded-lg border border-danger/40 bg-danger-soft/90 p-3.5 text-xs text-danger">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <p>{loginError}</p>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4" noValidate>
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Administrator Email
                </label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@secureexam.edu"
                  className="w-full rounded-md border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 outline-none focus:border-accent-400 focus:ring-1 focus:ring-accent-400"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Master Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full rounded-md border border-white/20 bg-white/10 px-3.5 py-2.5 pr-10 text-sm text-white placeholder-slate-400 outline-none focus:border-accent-400 focus:ring-1 focus:ring-accent-400"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  size="md"
                  className="w-full bg-accent-500 hover:bg-accent-600 border-accent-500 text-navy-950 font-bold"
                  disabled={isLoggingIn}
                >
                  {isLoggingIn ? 'Authenticating Admin...' : 'Authorize & Enter Workspace'}
                </Button>
              </div>
            </form>

            <div className="mt-6 border-t border-white/10 pt-4 text-center">
              <Link to="/" className="text-xs text-slate-400 hover:text-white transition">
                &larr; Return to Public Portal
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Authenticated Administrator Console
  return (
    <div className="min-h-screen bg-surface">
      {/* Admin Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-line bg-navy-950 text-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white">
              <ShieldCheck size={20} />
            </span>
            <div>
              <h1 className="font-serif text-lg font-bold leading-tight">Examination Administration Console</h1>
              <p className="text-[11px] text-slate-400">Question Bank & Exam Management Controller</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300">
              <span className="h-2 w-2 rounded-full bg-success"></span>
              <span>{adminUser?.name || 'Administrator'}</span>
            </div>
            <button
              type="button"
              onClick={() => logout('admin')}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition"
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Phase 3 Admin Navigation Bar */}
        <div className="border-t border-white/10 bg-navy-900/90 px-4 sm:px-6 lg:px-8">
          <nav className="mx-auto max-w-7xl flex items-center space-x-1 sm:space-x-4 py-2 overflow-x-auto">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'students', label: 'Student Management', icon: Users },
              { id: 'questions', label: 'Question Bank', icon: BookOpen },
              { id: 'exams', label: 'Exam Management', icon: Calendar },
              { id: 'results', label: 'Results & Analytics', icon: Award },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition shrink-0 ${
                    isActive
                      ? 'bg-accent-500 text-navy-950 font-bold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Admin Content Body */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Action Alert Banner */}
        {notification && (
          <div
            className={`rounded-lg p-4 text-xs sm:text-sm border flex items-center justify-between transition-all ${
              notification.type === 'success'
                ? 'border-success/30 bg-success-soft text-success'
                : 'border-danger/30 bg-danger-soft text-danger'
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              <span>{notification.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="font-bold text-sm ml-4 hover:opacity-75"
            >
              &times;
            </button>
          </div>
        )}

        {/* 1. Dashboard Overview */}
        {activeSection === 'dashboard' && (
          <AdminDashboardOverview
            onNavigate={(sec) => setActiveSection(sec)}
            stats={stats}
            onRefreshStats={fetchStats}
          />
        )}

        {/* 2. Student Management */}
        {activeSection === 'students' && (
          <StudentManagementSection onNotify={showNotification} />
        )}

        {/* 3. Question Bank */}
        {activeSection === 'questions' && (
          <QuestionBankSection onNotify={showNotification} />
        )}

        {/* 4. Exam Management */}
        {activeSection === 'exams' && (
          <ExamManagementSection onNotify={showNotification} />
        )}

        {/* 5. Results & Academic Analytics */}
        {activeSection === 'results' && (
          <AdminResultsAnalyticsSection showNotification={showNotification} />
        )}
      </main>
    </div>
  );
}
