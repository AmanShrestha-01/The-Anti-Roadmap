import type { Metadata } from "next";

import { IntakeForm } from "@/components/intake/intake-form";

export const metadata: Metadata = {
  title: "Founder intake · The Anti-Roadmap",
  description: "Describe your company, goal and weekly capacity, then review and confirm the draft.",
};

export default function IntakePage() {
  return (
    <div className="max-w-2xl">
      <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-muted">
        Step 1 of 2 · Describe your company
      </p>
      <h1 className="mt-3 font-display text-4xl leading-[1.05] text-ink sm:text-5xl">
        Your strategic context
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-soft">
        Every future review is measured against this: what you are building, the goal that
        matters now, and the hours you actually have. You will review and confirm it next.
      </p>
      <p className="mt-6 rounded-xl border border-line bg-paper-2 px-4 py-3 text-sm text-ink-soft">
        Early preview: there are no accounts yet, and drafts are kept only in the API&apos;s
        memory, so they disappear when it restarts. Use example data, not confidential details.
        No AI reads your answers in this version.
      </p>
      <div className="mt-12">
        <IntakeForm />
      </div>
    </div>
  );
}
