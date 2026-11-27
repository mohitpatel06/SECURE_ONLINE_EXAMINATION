import { ShieldCheck, ClipboardList, ListChecks, Award, Library, Eye } from 'lucide-react';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Secure Student Authentication',
    text: 'Email verification, hashed passwords and administrator approval keep access limited to registered students.',
  },
  {
    icon: ClipboardList,
    title: 'Online Examination Management',
    text: 'Create, schedule and publish examinations with eligibility rules for course, branch and semester.',
  },
  {
    icon: ListChecks,
    title: 'Automatic Evaluation',
    text: 'Objective answers are evaluated on the server when an attempt is submitted, with optional negative marking.',
  },
  {
    icon: Award,
    title: 'Result Management',
    text: 'Review results, publish them when they are ready and export them to Excel or CSV.',
  },
  {
    icon: Library,
    title: 'Question Bank Management',
    text: 'Organize questions by subject, unit and difficulty, or import them from an Excel or CSV file.',
  },
  {
    icon: Eye,
    title: 'Examination Activity Monitoring',
    text: 'Tab switches and fullscreen exits are recorded so administrators can review them after the exam.',
  },
];

export default function Features() {
  return (
    <section id="features" className="scroll-mt-16 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold">Everything needed to run an examination</h2>
          <p className="mt-3 text-lg leading-relaxed text-muted">
            From student registration to published results, each step is handled in one place.
          </p>
        </div>

        {/* gap-px on a tinted container draws the dividers between cells */}
        <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article key={title} className="bg-white p-6">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-md bg-accent-50 text-navy-800"
                aria-hidden="true"
              >
                <Icon size={20} />
              </span>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
