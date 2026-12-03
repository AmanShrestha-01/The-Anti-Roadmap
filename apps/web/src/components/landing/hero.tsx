import { DecisionPreview } from "./decision-preview";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--color-line)_1px,transparent_1px)] bg-[size:72px_100%] opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />
      <div className="relative mx-auto grid max-w-6xl gap-14 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16 lg:pb-28 lg:pt-24">
        <div>
          <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-muted">
            A skeptical cofounder for early-stage founders
          </p>
          <h1
            id="hero-title"
            className="mt-5 font-display text-5xl leading-[0.98] text-ink sm:text-6xl lg:text-7xl"
          >
            Every yes is a no to{" "}
            <span className="relative whitespace-nowrap">
              <span className="relative z-10">something else.</span>
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-[0.12em] h-[0.12em] rounded-full bg-drop-bright/80"
              />
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
            The Anti-Roadmap will review your commitments against your goal and the hours you
            actually have. For each one it will argue for{" "}
            <strong className="text-do">DO</strong>, <strong className="text-defer">DEFER</strong>{" "}
            or <strong className="text-drop">DROP</strong>, show its evidence, admit what it
            doesn&apos;t know and name what each choice costs. You will make the final call.
            These reviews are in development and not yet available.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <a
              href="#workflows"
              className="inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-ink-soft"
            >
              See the two workflows
            </a>
            <a
              href="#status"
              className="inline-flex items-center justify-center rounded-full border border-ink/20 px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-ink/50"
            >
              What&apos;s built so far
            </a>
          </div>
        </div>
        <DecisionPreview />
      </div>
    </section>
  );
}
