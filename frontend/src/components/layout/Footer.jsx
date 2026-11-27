import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck } from 'lucide-react';
import { APP_NAME, APP_DESCRIPTOR, INSTITUTION_NAME } from '../../config/app.js';

const LINK_CLASS = 'rounded text-sm text-slate-300 transition-colors hover:text-white hover:underline underline-offset-4';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-navy-900 bg-navy-950 text-slate-300 overflow-x-hidden">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:grid-cols-2 md:grid-cols-4">
        {/* Brand & Mission column */}
        <div className="sm:col-span-2">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-md bg-white/10 text-white"
              aria-hidden="true"
            >
              <GraduationCap size={20} />
            </span>
            <span className="font-serif text-xl font-bold tracking-tight text-white">{APP_NAME}</span>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            {APP_DESCRIPTOR} for conducting secure online examinations, managing question banks, automated evaluation,
            and publishing academic results with administrator oversight.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 text-xs text-slate-400 bg-white/5 px-3 py-1.5 rounded border border-white/10">
            <ShieldCheck size={14} className="text-accent-200" />
            <span>Encrypted sessions & single-use email verification</span>
          </div>
        </div>

        {/* Platform links */}
        <div>
          <h2 className="font-sans text-xs font-semibold tracking-wider uppercase text-slate-200">Platform</h2>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link to="/#features" className={LINK_CLASS}>
                Key Features
              </Link>
            </li>
            <li>
              <Link to="/#how-it-works" className={LINK_CLASS}>
                How It Works
              </Link>
            </li>
            <li>
              <Link to="/#about" className={LINK_CLASS}>
                About System
              </Link>
            </li>
          </ul>
        </div>

        {/* Student links */}
        <div>
          <h2 className="font-sans text-xs font-semibold tracking-wider uppercase text-slate-200">Students</h2>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link to="/login" className={LINK_CLASS}>
                Student Sign In
              </Link>
            </li>
            <li>
              <Link to="/register" className={LINK_CLASS}>
                Create Account
              </Link>
            </li>
            <li>
              <Link to="/verify-email" className={LINK_CLASS}>
                Verify Email
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Sub-footer copyright */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            &copy; {year} {APP_NAME}. Academic College Examination Portal.
          </p>
          {INSTITUTION_NAME && <p className="text-slate-300">{INSTITUTION_NAME}</p>}
        </div>
      </div>
    </footer>
  );
}
