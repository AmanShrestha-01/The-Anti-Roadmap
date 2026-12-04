import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ContextSummary, formatUtc } from "@/components/intake/context-summary";
import { DraftWorkspace } from "@/components/intake/draft-workspace";
import { modelDisplayName } from "@/lib/review/present";
import { getAiStatus, getStrategicContext } from "@/lib/strategic-context/api-client";
import { isContextId, type StrategicContext } from "@/lib/strategic-context/types";

export const metadata: Metadata = {
  title: "Review your strategic context · The Anti-Roadmap",
  // Draft URLs act as the only key to a draft until accounts exist; keep them out of indexes.
  robots: { index: false, follow: false },
};

export default async function ContextPage({ params }: PageProps<"/intake/[contextId]">) {
  const { contextId } = await params;
  if (!isContextId(contextId)) notFound();

  const result = await getStrategicContext(contextId);
  if (!result.ok) {
    if (result.kind === "not_found") notFound();
    return <Unavailable message={result.message} />;
  }

  const context = result.data;
  return context.status === "confirmed" ? (
    <Confirmed context={context} />
  ) : (
    <>
      <Heading
        step="Step 2 of 2 · Review and confirm"
        title="Is this right?"
        intro="Check the draft, fix anything that is off, then confirm. Only confirmed context will be used by later reviews."
      />
      <div className="mt-12">
        {/* Keyed by version: a saved edit re-mounts the workspace with fresh state. */}
        <DraftWorkspace key={context.version} context={context} />
      </div>
    </>
  );
}

function Heading({ step, title, intro }: { step: string; title: string; intro: string }) {
  return (
    <div className="max-w-2xl">
      <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-muted">{step}</p>
      <h1 className="mt-3 font-display font-semibold text-4xl leading-[1.05] text-ink sm:text-5xl">{title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-soft">{intro}</p>
    </div>
  );
}

async function Confirmed({ context }: { context: StrategicContext }) {
  const ai = await getAiStatus();
  const model = ai.ok && ai.data.model ? modelDisplayName(ai.data.model) : null;
  return (
    <>
      <Heading
        step="All set"
        title="You're set up. What's competing for your time?"
        intro="Everything you plan is now measured against the goal and hours below. Start with your week: list what's on your plate and sort it into a week that fits."
      />
      <div className="mt-10 max-w-2xl rounded-2xl border border-line bg-white/70 p-6">
        <p className="font-mono text-xs uppercase tracking-wider text-muted">
          Confirmed {context.confirmed_at ? formatUtc(context.confirmed_at) : ""} · version{" "}
          {context.version}
        </p>
        <div className="mt-4">
          <ContextSummary details={context.details} />
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href={`/week/${context.id}`}
          className="inline-flex items-center justify-center rounded-full bg-electric px-6 py-3 text-sm font-semibold text-charcoal transition-colors hover:bg-electric-deep"
        >
          Plan my week (Monday Sort)
        </Link>
        <Link
          href={`/review/${context.id}`}
          className="inline-flex items-center justify-center rounded-full border border-ink/20 px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-ink/50"
        >
          Check a new idea{model ? ` with ${model}` : ""}
        </Link>
        <Link
          href={`/intake/${context.id}/capacity`}
          className="inline-flex items-center justify-center rounded-full border border-ink/20 px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-ink/50"
        >
          Just check my hours (no AI)
        </Link>
        <Link
          href="/intake"
          className="inline-flex items-center justify-center rounded-full border border-ink/20 px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-ink/50"
        >
          Set up another company
        </Link>
      </div>
      <p className="mt-6 max-w-2xl text-sm text-muted">
        The AI only ever suggests (a sort for your week, or do it now, wait or drop it for an
        idea); you decide. Saving decisions is
        planned for a later version. These answers are kept only until the server restarts and
        can no longer be edited.
      </p>
    </>
  );
}

function Unavailable({ message }: { message: string }) {
  return (
    <div className="max-w-2xl">
      <Heading step="Founder intake" title="We couldn't load this strategic context." intro={message} />
      <p className="mt-6 text-sm text-muted">
        This error did not change your strategic context.
      </p>
    </div>
  );
}
