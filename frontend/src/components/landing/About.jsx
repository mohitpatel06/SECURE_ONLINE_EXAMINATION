import { Info } from 'lucide-react';

export default function About() {
  return (
    <section id="about" className="scroll-mt-16 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold">About the platform</h2>
          <p className="mt-3 text-lg leading-relaxed text-muted">
            An online examination system built for colleges. Students sit examinations in the browser, and
            administrators manage everything from a separate, protected workspace.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-line p-6">
            <h3 className="text-lg font-semibold">For students</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[0.9375rem] leading-relaxed text-muted marker:text-accent-500">
              <li>Register and verify your email address.</li>
              <li>Take examinations you are eligible for.</li>
              <li>View your own published results and examination history.</li>
            </ul>
          </div>
          <div className="rounded-lg border border-line p-6">
            <h3 className="text-lg font-semibold">For administrators</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[0.9375rem] leading-relaxed text-muted marker:text-accent-500">
              <li>Approve student accounts and manage the question bank.</li>
              <li>Schedule examinations and publish results.</li>
              <li>Review analytics and examination activity logs.</li>
            </ul>
          </div>
        </div>

        <p className="mt-6 flex items-start gap-3 rounded-lg border border-line bg-surface p-4 text-sm leading-relaxed text-muted">
          <Info size={18} className="mt-0.5 shrink-0 text-navy-700" aria-hidden="true" />
          <span>
            Activity monitoring records events such as tab switches for administrators to review. Browser-based
            monitoring assists review; it cannot prevent cheating completely, and no student is penalized
            automatically because of a single event.
          </span>
        </p>
      </div>
    </section>
  );
}
