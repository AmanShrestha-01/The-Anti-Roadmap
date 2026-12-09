import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ContextSummary, formatUtc } from "@/components/intake/context-summary";
import { Icon, type IconName } from "@/components/demo/ui";
import { DraftWorkspace } from "@/components/intake/draft-workspace";
import { modelWithProvider } from "@/lib/review/present";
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
        intro="Check it, fix it, confirm it. Your AI agents only use what you confirm."
      />
      <div className="mt-10">
        {/* Keyed by version: a saved edit re-mounts the workspace with fresh state. */}
        <DraftWorkspace key={context.version} context={context} />
      </div>
    </>
  );
}

function Heading({ step, title, intro }: { step: string; title: string; intro: string }) {
  return (
    <div className="max-w-3xl">
      <p className="kicker text-electric-ink">{step}</p>
      <h1 className="mt-3 text-[clamp(2.6rem,5.4vw,4.4rem)] font-bold leading-[0.98] tracking-[-0.012em] text-charcoal">{title}</h1>
      <p className="mt-4 text-xl leading-relaxed text-slate">{intro}</p>
    </div>
  );
}

async function Confirmed({ context }: { context: StrategicContext }) {
  const ai = await getAiStatus();
  const model = ai.ok && ai.data.model ? modelWithProvider(ai.data.model, ai.data.provider) : null;
  return (
    <>
      <Heading
        step="All set"
        title="You're set up. What's competing for your time?"
        intro="Your goal and hours are locked in. Start with your week."
      />
      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <div className="order-2 rounded-[28px] bg-surface/80 p-6 shadow-[0_1px_0_rgba(23,25,35,0.04),0_30px_60px_-36px_rgba(23,25,35,0.35)] ring-1 ring-charcoal/[0.06] backdrop-blur-xl sm:p-8 lg:order-1">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-go-soft px-3 py-1 text-sm font-semibold text-go">
            <Icon name="check" className="size-3.5" />
            Confirmed {context.confirmed_at ? formatUtc(context.confirmed_at) : ""} · version {context.version}
          </p>
          <div className="mt-4">
            <ContextSummary details={context.details} />
          </div>
        </div>
        <div className="relative isolate order-1 space-y-3 lg:order-2">
          {/* A soft colour field for the glass to sit on; it stays inside its box on phones. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 rounded-[28px] bg-[radial-gradient(circle_at_90%_0%,rgba(255,255,255,0.08),transparent_45%),radial-gradient(circle_at_10%_100%,rgba(255,255,255,0.08),transparent_45%)]"
          />
          <NextStep href={`/week/${context.id}`} icon="calendar" title="Plan my week (Monday Sort)" body="Pour it all in. 4 AI agents help you cut it down." primary />
          <NextStep
            href={`/review/${context.id}`}
            icon="spark"
            title="Check a new idea before it takes your week"
            body={`Ravenclaw, Slytherin, Gryffindor and Hufflepuff say DO, DEFER or DROP${model ? `, on ${model}` : ""}.`}
          />
          <NextStep href={`/intake/${context.id}/capacity`} icon="clock" title="Just check my hours (no AI)" body="Does one more thing fit?" />
          <NextStep href="/intake" icon="plus" title="Set up another company" body="Start again with new answers." />
          <p className="px-1 pt-2 text-sm text-quiet">The AI suggests. You decide. No accounts yet: keep this page&apos;s link.</p>
        </div>
      </div>
    </>
  );
}

function NextStep({ href, icon, title, body, primary = false }: { href: string; icon: IconName; title: string; body: string; primary?: boolean }) {
  // Glass cards: the first step is marked by a green edge and glow, not a solid fill.
  return (
    <Link
      href={href}
      className={`group flex items-center gap-4 rounded-[22px] p-4 pr-5 text-charcoal backdrop-blur-xl transition-[box-shadow,background-color] ${
        primary
          ? "bg-surface/55 shadow-[0_0_0_1.5px_rgba(255,255,255,0.7),0_0_0_6px_rgba(255,255,255,0.10),0_22px_44px_-26px_rgba(255,255,255,0.75)] hover:bg-surface/75"
          : "bg-surface/50 shadow-[0_0_0_1px_rgba(23,25,35,0.07),0_16px_32px_-28px_rgba(23,25,35,0.4)] hover:bg-surface/75 hover:shadow-[0_0_0_1px_rgba(23,25,35,0.18),0_16px_32px_-28px_rgba(23,25,35,0.4)]"
      }`}
    >
      <span
        className={`grid size-11 shrink-0 place-items-center rounded-2xl ring-1 ${
          primary ? "bg-electric/15 text-electric-ink ring-electric/35" : "bg-surface/70 text-slate ring-charcoal/[0.07]"
        }`}
      >
        <Icon name={icon} className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold tracking-[-0.02em]">{title}</span>
        <span className="block text-sm text-quiet">{body}</span>
      </span>
      <Icon name="arrow" className={`size-5 shrink-0 transition-transform group-hover:translate-x-1 ${primary ? "text-electric-ink" : "text-quiet"}`} />
    </Link>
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
