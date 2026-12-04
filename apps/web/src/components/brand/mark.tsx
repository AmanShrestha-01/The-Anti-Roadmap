/**
 * The Anti-Roadmap mark: a roadmap (a line through three milestones) struck out by one
 * diagonal cut, the same idea as the struck "Roadmap" in the wordmark. Pure SVG, so it
 * renders the same on the server and in the favicon.
 */
export function Mark({ className = "size-7", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <rect width="32" height="32" rx="8" fill="#0b0d10" />
      <path d="M7 16h18" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="8" cy="16" r="2.4" fill="#0b0d10" stroke="#ffffff" strokeWidth="1.75" />
      <circle cx="16" cy="16" r="2.4" fill="#0b0d10" stroke="#ffffff" strokeWidth="1.75" />
      <circle cx="24" cy="16" r="2.4" fill="#ffffff" />
      <path d="M9.5 25.5 22.5 6.5" stroke="#e0442f" strokeWidth="2.75" strokeLinecap="round" />
    </svg>
  );
}
