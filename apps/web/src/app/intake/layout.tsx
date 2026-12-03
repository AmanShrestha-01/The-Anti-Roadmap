import Link from "next/link";

export default function IntakeLayout({ children }: LayoutProps<"/intake">) {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line/80 bg-paper/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
          <Link href="/" className="font-display text-xl leading-none text-ink">
            The Anti-Roadmap
          </Link>
          <span className="rounded-full border border-line bg-paper-2 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-muted">
            Founder intake
          </span>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-24 pt-12 sm:px-8 lg:pt-16">
        {children}
      </main>
    </>
  );
}
