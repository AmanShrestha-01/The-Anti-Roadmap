import Link from "next/link";

import { Mark } from "@/components/brand/mark";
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
        <Link
          href="/demo"
          className="rounded-full border border-line bg-paper-2 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-ink-soft transition-colors hover:border-ink/40 hover:text-ink"
        >
          Try the prototype →
        </Link>
      </div>
    </header>
  );
}

function Logo() {
  return (
    <span aria-hidden className="grid size-[26px] place-items-center rounded-md bg-ink text-paper">
      <Mark className="size-5" />
    </span>
  );
}
