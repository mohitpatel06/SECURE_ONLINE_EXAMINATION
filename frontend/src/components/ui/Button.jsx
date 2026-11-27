import { Link } from 'react-router-dom';

// Two sizes, three variants: keeps every button on the site consistent.
const BASE =
  'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60';

const SIZES = {
  md: 'h-11 px-5 text-[0.9375rem]',
  sm: 'h-9 px-4 text-sm',
};

const VARIANTS = {
  primary: 'border border-navy-900 bg-navy-900 text-white hover:bg-navy-800',
  secondary: 'border border-navy-900 bg-white text-navy-900 hover:bg-accent-50',
  ghost: 'border border-transparent text-navy-900 hover:bg-accent-50',
};

// Renders a router <Link> when `to` is given, otherwise a <button>.
export default function Button({ to, variant = 'primary', size = 'md', className = '', children, ...props }) {
  const classes = `${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  );
}
