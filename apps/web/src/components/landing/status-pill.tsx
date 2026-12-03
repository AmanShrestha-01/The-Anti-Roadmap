import type { BuildStatus } from "@/content/landing";

export function StatusPill({ status }: { status: BuildStatus }) {
  if (status === "built") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-paper">
        <span aria-hidden className="size-1.5 rounded-full bg-do-soft" />
        Built
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-dashed border-muted/60 px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-muted">
      <span aria-hidden className="size-1.5 rounded-full border border-muted" />
      Planned
    </span>
  );
}
