import { Icon } from "@/components/demo/ui";

/**
 * Marks real model output. Deliberately unlike the yellow "Demo" label: electric blue,
 * a spark instead of a flask, and the word "Live".
 */
export function LiveLabel({ model, className = "" }: { model?: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-electric px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-charcoal ${className}`}
    >
      <Icon name="spark" className="size-3.5" />
      Live AI{model ? <span className="normal-case tracking-normal opacity-80">· {model}</span> : null}
    </span>
  );
}
