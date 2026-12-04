/**
 * The Anti-Roadmap mark: one origin, three possible roads. Two are cut short; one
 * continues to a destination. Choosing what not to build, in a glyph.
 * Pure SVG so it renders the same on the server, in the favicon and on any theme;
 * the pruned roads use `currentColor`.
 */
export function Mark({ className = "size-7", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id="anti-roadmap-mark" x1="4" y1="16" x2="30" y2="16" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563eb" />
          <stop offset="1" stopColor="#b8a4ff" />
        </linearGradient>
      </defs>
      <g stroke="currentColor" strokeOpacity="0.38" strokeWidth="2" strokeLinecap="round">
        <path d="M4 16c5 0 5.5-7 10.5-7" />
        <path d="M17.5 6.5v5" />
        <path d="M4 16c5 0 5.5 7 10.5 7" />
        <path d="M17.5 20.5v5" />
      </g>
      <path d="M4 16h18.5" stroke="url(#anti-roadmap-mark)" strokeWidth="2.25" strokeLinecap="round" />
      <circle cx="26" cy="16" r="5.25" stroke="#b8a4ff" strokeOpacity="0.7" />
      <circle cx="26" cy="16" r="2.75" fill="url(#anti-roadmap-mark)" />
      <circle cx="4" cy="16" r="1.75" fill="currentColor" />
    </svg>
  );
}
