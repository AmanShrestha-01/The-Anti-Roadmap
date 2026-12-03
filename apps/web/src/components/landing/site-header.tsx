import { navLinks } from "@/content/landing";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5 text-ink">
          <Logo />
          <span className="font-display text-xl leading-none">The Anti-Roadmap</span>
        </a>
        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-7 text-sm text-ink-soft">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="transition-colors hover:text-ink">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <span className="rounded-full border border-line bg-paper-2 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-muted">
          Early preview
        </span>
      </div>
    </header>
  );
}

function Logo() {
  return (
    <svg aria-hidden width="26" height="26" viewBox="0 0 26 26" fill="none">
      <rect x="0.75" y="0.75" width="24.5" height="24.5" rx="6" className="fill-ink" />
      <path d="M7 9h12M7 13h8M7 17h5" className="stroke-paper" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M6 20 20 6" className="stroke-drop-bright" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
