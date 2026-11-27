import Button from '../ui/Button.jsx';
import { ShieldCheck, Award, CheckCircle2 } from 'lucide-react';

export default function Hero() {
  return (
    <section id="home" className="scroll-mt-16 border-b border-line bg-gradient-to-b from-surface via-surface to-white">
      <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28">
        {/* Subtle Institutional Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-accent-200 bg-accent-50 px-3.5 py-1 text-xs font-semibold text-navy-800 mb-6 shadow-sm">
          <ShieldCheck size={14} className="text-accent-600" />
          <span>Academic Integrity & Verification System</span>
        </div>

        {/* Hero Heading */}
        <h1 className="text-4xl font-serif font-bold tracking-tight text-navy-950 sm:text-5xl lg:text-6xl leading-[1.15]">
          Secure Online Examinations Made Simple
        </h1>

        {/* Hero Description */}
        <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg leading-relaxed text-muted">
          Conduct secure online examinations, enable automatic server-side evaluation, and manage student performance
          and results through one unified academic portal.
        </p>

        {/* Primary Call to Action Buttons */}
        <div className="mt-10 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <Button to="/login" size="md" className="w-full sm:w-auto shadow-sm">
            Student Sign In
          </Button>
          <Button to="/register" variant="secondary" size="md" className="w-full sm:w-auto shadow-sm">
            Create Account
          </Button>
        </div>

        {/* Trust Points */}
        <div className="mt-12 pt-8 border-t border-line/60 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left max-w-2xl mx-auto">
          <div className="flex items-center gap-2.5 text-xs text-muted">
            <CheckCircle2 size={16} className="text-success shrink-0" />
            <span>Strict administrator approval</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-muted">
            <CheckCircle2 size={16} className="text-success shrink-0" />
            <span>Automated scoring & grading</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-muted">
            <CheckCircle2 size={16} className="text-success shrink-0" />
            <span>Single-use email verification</span>
          </div>
        </div>
      </div>
    </section>
  );
}
