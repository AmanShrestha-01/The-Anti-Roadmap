import Link from "next/link";

export default function ContextNotFound() {
  return (
    <div className="max-w-2xl">
      <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-muted">
        Founder intake
      </p>
      <h1 className="mt-3 font-display font-semibold text-4xl leading-[1.05] text-ink sm:text-5xl">
        This strategic context doesn&apos;t exist.
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-soft">
        The link may be wrong, or it was lost: strategic contexts, drafts and confirmed ones
        alike, are kept only in the API&apos;s memory in this early version, so they disappear
        when it restarts.
      </p>
      <Link
        href="/intake"
        className="mt-8 inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-ink-soft"
      >
        Start a new intake
      </Link>
    </div>
  );
}
