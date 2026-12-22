/** Three messages in, one case out. */
export function Logo({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect width="28" height="28" rx="6" fill="#0b57c4" />
      <path d="M6 8h4.5L16 14h6M6 20h4.5L16 14M6 14h10" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}
