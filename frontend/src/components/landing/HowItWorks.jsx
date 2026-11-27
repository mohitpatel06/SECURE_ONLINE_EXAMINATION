// This content is a real sequence, so numbered steps are appropriate here.
const STEPS = [
  {
    title: 'Create your account',
    text: 'Register with any valid email address and verify it using the link we send.',
  },
  {
    title: 'Wait for approval',
    text: 'An administrator reviews your registration and approves your account.',
  },
  {
    title: 'Take your examinations',
    text: 'Open the examinations you are eligible for during their scheduled window.',
  },
  {
    title: 'View your results',
    text: 'See your score and history once the administrator publishes the results.',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16 border-y border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold">How it works</h2>
          <p className="mt-3 text-lg leading-relaxed text-muted">Four steps from registration to results.</p>
        </div>

        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-sm font-semibold text-white">
                {index + 1}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
