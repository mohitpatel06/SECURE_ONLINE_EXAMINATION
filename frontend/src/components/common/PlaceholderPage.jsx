import Button from '../ui/Button.jsx';

// Shown for routes whose real screens are built in a later phase.
export default function PlaceholderPage({ title, description, phase, icon: Icon }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 sm:px-6">
      <div className="rounded-lg border border-line bg-white p-8 text-center shadow-panel">
        {Icon && (
          <span
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-accent-50 text-navy-800"
            aria-hidden="true"
          >
            <Icon size={24} />
          </span>
        )}
        <h1 className="mt-5 text-2xl font-semibold">{title}</h1>
        <p className="mt-3 leading-relaxed text-muted">{description}</p>
        {phase && <p className="mt-2 text-sm text-muted">Planned for {phase}.</p>}
        <Button to="/" variant="secondary" className="mt-7">
          Back to home
        </Button>
      </div>
    </div>
  );
}
