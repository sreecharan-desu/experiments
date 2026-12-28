export function Logo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="36"
      height="36"
      viewBox="0 0 44 44"
      fill="none"
      className={className}
      aria-hidden
    >
      <line x1="10" y1="14" x2="34" y2="14" stroke="#85B7EB" strokeWidth="2.5" strokeLinecap="round" />
      <line
        x1="10"
        y1="22"
        x2="34"
        y2="22"
        stroke="currentColor"
        className="logo-stroke-white text-primary"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <line x1="10" y1="30" x2="34" y2="30" stroke="#85B7EB" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="22" y1="10" x2="22" y2="34" stroke="#378ADD" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="22" cy="22" r="4" fill="currentColor" className="logo-fill-white text-primary" />
      <circle cx="22" cy="14" r="2.5" fill="#85B7EB" />
      <circle cx="22" cy="30" r="2.5" fill="#85B7EB" />
      <circle cx="10" cy="22" r="2.5" fill="#85B7EB" />
      <circle cx="34" cy="22" r="2.5" fill="#85B7EB" />
    </svg>
  );
}
