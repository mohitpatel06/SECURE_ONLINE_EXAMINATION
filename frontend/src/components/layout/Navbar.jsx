import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Menu, X, LogOut, User as UserIcon, LayoutDashboard, ShieldCheck, Award } from 'lucide-react';
import { APP_NAME } from '../../config/app.js';
import Button from '../ui/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Features', to: '/#features' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'About', to: '/#about' },
];

const LINK_CLASS =
  'rounded-md px-3 py-2 text-sm font-medium text-navy-900 transition-colors hover:bg-accent-50 hover:text-accent-600';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { studentUser, adminUser, isStudent, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = (role) => {
    logout(role);
    closeMenu();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur-sm shadow-xs">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6"
      >
        {/* Left: Logo and Portal Title */}
        <div className="flex items-center">
          <Link
            to="/"
            onClick={closeMenu}
            className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
          >
            <span
              className="flex h-9 w-9 items-center justify-center rounded-md bg-navy-900 text-white shadow-xs"
              aria-hidden="true"
            >
              <GraduationCap size={20} />
            </span>
            <span className="font-serif text-xl font-bold tracking-tight text-navy-950">{APP_NAME}</span>
          </Link>
        </div>

        {/* Center: Navigation Links */}
        <div className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <Link key={link.label} to={link.to} className={LINK_CLASS}>
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right: Action Buttons or Authenticated Controls */}
        <div className="hidden md:flex items-center gap-3">
          {/* If Student is logged in, show student profile controls */}
          {isStudent && studentUser ? (
            <div className="flex items-center gap-2">
              <Link
                to="/student/dashboard"
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-accent-50 transition"
              >
                <LayoutDashboard size={15} />
                <span>Dashboard</span>
              </Link>
              <Link
                to="/student/results"
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-accent-50 transition"
              >
                <Award size={15} />
                <span>My Results</span>
              </Link>
              <div className="flex items-center gap-2 pl-2 border-l border-line">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-navy-100 text-navy-800 text-xs font-bold">
                  {studentUser?.name ? studentUser.name.charAt(0).toUpperCase() : 'S'}
                </span>
                <span className="text-sm font-medium text-navy-900 max-w-[120px] truncate">
                  {studentUser?.name?.split(' ')[0] || 'Student'}
                </span>
                <button
                  type="button"
                  onClick={() => handleLogout('student')}
                  className="text-muted hover:text-danger p-1 rounded-md transition-colors"
                  title="Sign Out Student"
                >
                  <LogOut size={16} />
                </button>
              </div>
            </div>
          ) : isAdmin && adminUser ? (
            /* If Admin is logged in, show admin console button and sign out */
            <div className="flex items-center gap-3">
              <Link
                to="/secure-admin-portal"
                className="inline-flex items-center gap-1.5 rounded-md border border-accent-200 bg-accent-50 px-3 py-1 text-xs font-semibold text-accent-700 hover:bg-accent-100"
              >
                <ShieldCheck size={14} />
                <span>Admin Console</span>
              </Link>
              <div className="flex items-center gap-2 pl-2 border-l border-line">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-navy-900 text-xs font-bold">
                  A
                </span>
                <span className="text-sm font-medium text-navy-900 max-w-[120px] truncate">
                  {adminUser?.name?.split(' ')[0] || 'Admin'}
                </span>
                <button
                  type="button"
                  onClick={() => handleLogout('admin')}
                  className="text-muted hover:text-danger p-1 rounded-md transition-colors"
                  title="Sign Out Admin"
                >
                  <LogOut size={16} />
                </button>
              </div>
            </div>
          ) : (
            /* Unauthenticated Visitor */
            <div className="flex items-center gap-2">
              <Link to="/login" className={LINK_CLASS}>
                Student Sign In
              </Link>
              <Button to="/register" size="sm">
                Create Account
              </Button>
            </div>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-md text-navy-900 hover:bg-accent-50 md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Mobile navigation panel */}
      {menuOpen && (
        <div id="mobile-menu" className="border-t border-line bg-white shadow-lg md:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 sm:px-6">
            {NAV_LINKS.map((link) => (
              <Link key={link.label} to={link.to} onClick={closeMenu} className={LINK_CLASS}>
                {link.label}
              </Link>
            ))}

            <div className="my-2 border-t border-line pt-2">
              {isStudent && studentUser ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 px-3 py-1 text-sm font-semibold text-navy-900">
                    <UserIcon size={16} />
                    <span>{studentUser.name}</span>
                  </div>
                  <Link
                    to="/student/dashboard"
                    onClick={closeMenu}
                    className="rounded-md px-3 py-2 text-sm font-medium text-navy-900 hover:bg-accent-50"
                  >
                    Student Dashboard
                  </Link>
                  <Link
                    to="/student/results"
                    onClick={closeMenu}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-navy-900 hover:bg-accent-50"
                  >
                    <Award size={16} />
                    <span>My Results</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleLogout('student')}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft text-left"
                  >
                    <LogOut size={16} />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : isAdmin && adminUser ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 px-3 py-1 text-sm font-semibold text-navy-900">
                    <ShieldCheck size={16} />
                    <span>{adminUser.name}</span>
                  </div>
                  <Link
                    to="/secure-admin-portal"
                    onClick={closeMenu}
                    className="rounded-md px-3 py-2 text-sm font-medium text-accent-700 hover:bg-accent-50"
                  >
                    Admin Console
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleLogout('admin')}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft text-left"
                  >
                    <LogOut size={16} />
                    <span>Sign Out Admin</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link to="/login" onClick={closeMenu} className={LINK_CLASS}>
                    Student Sign In
                  </Link>
                  <Button to="/register" onClick={closeMenu} className="w-full">
                    Create Account
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
