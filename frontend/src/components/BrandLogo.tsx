import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
}

export function BrandLogo({ to = '/' }: BrandLogoProps) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
    >
      <span className="w-9 h-9 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center shadow-sm">
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          confirmation_number
        </span>
      </span>
      <span className="font-headline text-headline-md text-light-on-surface">Verve</span>
    </Link>
  );
}
