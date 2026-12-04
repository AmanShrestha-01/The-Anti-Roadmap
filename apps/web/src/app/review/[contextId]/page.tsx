import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { btnSecondary, Eyebrow } from "@/components/demo/ui";
import { ReviewFlow } from "@/components/review/review-flow";
import { weekChoices } from "@/lib/review/form";
import { isFromMonday } from "@/lib/review/prefill";
import { reviewIdFrom } from "@/lib/review/session";
import type { ReviewSession } from "@/lib/review/types";
import { getAiStatus, getReviewSession, getStrategicContext } from "@/lib/strategic-context/api-client";
import { isContextId } from "@/lib/strategic-context/types";

export const metadata: Metadata = { title: "AI review" };

export default async function ReviewPage({ params, searchParams }: PageProps<"/review/[contextId]">) {
  const { contextId } = await params;
  const query = await searchParams;
  const fromMonday = isFromMonday(query);
  // `?review=<id>` restores an active review (kept in the API's memory until it restarts).
  const reviewId = reviewIdFrom(query);
  if (!isContextId(contextId)) notFound();

  const [result, ai, restored] = await Promise.all([
    getStrategicContext(contextId),
    getAiStatus(),
    reviewId ? getReviewSession(contextId, reviewId) : Promise.resolve(null),
  ]);
  const initialSession: ReviewSession | null = restored?.ok ? restored.data : null;
  if (!result.ok) {
    if (result.kind === "not_found") notFound();
    return <Heading title="We couldn't load this context." intro={result.message} />;
  }

  const context = result.data;
  if (context.status !== "confirmed") {
    return (
      <Heading
        title="Confirm your context first."
        intro="The review weighs a proposal against your confirmed goal and weekly hours. This context is still a draft."
      >
        <Link href={`/intake/${context.id}`} className={`${btnSecondary} mt-8`}>
          Review and confirm the draft
        </Link>
      </Heading>
    );
  }

  const d = context.details;
  return (
    <>
      <Heading
        title="Is this new idea worth your time right now?"
        intro="Got a new idea or request fighting for your hours? In two quick steps, get an honest second opinion: do it now, wait, or drop it. You always make the final call."
      >
        <dl className="mt-6 flex flex-wrap gap-2 text-sm">
          <Fact label="Your main goal">{d.primary_goal}</Fact>
          <Fact label="Hours you have each week">{d.weekly_capacity_hours}</Fact>
        </dl>
      </Heading>
      <ReviewFlow
        contextId={context.id}
        contextVersion={context.version}
        weeks={weekChoices(new Date())}
        capacityHours={d.weekly_capacity_hours}
        aiModel={ai.ok ? ai.data.model : null}
        aiConfigured={ai.ok ? ai.data.configured : null}
        fromMonday={fromMonday}
        initialSession={initialSession && initialSession.review.context.version === context.version ? initialSession : null}
        restoreMissing={reviewId !== null && !initialSession}
      />
      <div className="mx-auto w-full max-w-3xl px-5 pb-16 sm:px-8">
        <Link href={`/intake/${context.id}`} className="text-sm text-quiet underline underline-offset-4 hover:text-charcoal">
          Back to your goal and hours
        </Link>
      </div>
    </>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-2 rounded-full border border-rule bg-white px-3.5 py-1.5">
      <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-quiet">{label}</dt>
      <dd className="font-medium text-charcoal">{children}</dd>
    </div>
  );
}

function Heading({ title, intro, children }: { title: string; intro: string; children?: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-32 sm:px-8 sm:pt-36">
      <Eyebrow>AI second opinion</Eyebrow>
      <h1 className="mt-3 text-4xl font-bold leading-[1.02] tracking-tight text-charcoal sm:text-6xl">{title}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate">{intro}</p>
      {children}
    </div>
  );
}
