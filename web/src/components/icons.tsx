type IconProps = { className?: string };

export const ArrowUpRight = ({ className }: IconProps) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path
      d="M5.5 14.5 14.5 5.5M7 5.5h7.5V13"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const Instagram = ({ className }: IconProps) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <rect
      x="3.5"
      y="3.5"
      width="17"
      height="17"
      rx="5"
      stroke="currentColor"
      strokeWidth="1.7"
    />
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="17.5" cy="6.7" r="1" fill="currentColor" />
  </svg>
);

export const Checkmark = ({ className }: IconProps) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path
      d="m4 10.5 3.8 3.8L16 6.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const Compass = ({ className }: IconProps) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7.2" stroke="currentColor" strokeWidth="1.5" />
    <path
      d="m12.9 7.1-1.7 4.1-4.1 1.7 1.7-4.1 4.1-1.7Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const Asterisk = ({ className }: { className?: string }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path
      d="M10 1.5v17M1.5 10h17M3.99 3.99l12.02 12.02M16.01 3.99 3.99 16.01"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);
