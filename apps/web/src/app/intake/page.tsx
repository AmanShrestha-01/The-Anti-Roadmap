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
        Set up · about 2 minutes
      </p>
      <h1 className="mt-3 font-display font-semibold text-4xl leading-[1.05] text-ink sm:text-5xl">
        Tell us about your startup
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-soft">
        Before we can tell you which ideas deserve your time, we need three things: what you
        are building, the one goal that matters most right now, and how many hours you really
        have each week. You will check your answers on the next screen.
      </p>
      <p className="mt-6 rounded-xl border border-line bg-paper-2 px-4 py-3 text-sm text-ink-soft">
        Early preview: there are no accounts yet, and your answers are kept only until the
        server restarts. Use example details, not confidential ones. No AI reads this form;
        only the idea reviews you ask for later are sent to an AI model.
      </p>
      <div className="mt-12">
        <IntakeForm />
      </div>
    </div>
  );
}
