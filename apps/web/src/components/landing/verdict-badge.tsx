import type { Verdict } from "@/content/landing";

const styles: Record<Verdict, string> = {
  DO: "border-do/30 bg-do-soft text-do",
  DEFER: "border-defer/30 bg-defer-soft text-defer",
  DROP: "border-drop/30 bg-drop-soft text-drop",
};

type VerdictBadgeProps = {
  verdict: Verdict;
  muted?: boolean;
};

export function VerdictBadge({ verdict, muted = false }: VerdictBadgeProps) {
  const tone = muted ? "border-line bg-paper text-muted" : styles[verdict];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs font-semibold tracking-wider ${tone}`}
    >
      {verdict}
    </span>
  );
}
