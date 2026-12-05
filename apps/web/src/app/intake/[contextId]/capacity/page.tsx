import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CapacityForm } from "@/components/capacity/capacity-form";
import { getStrategicContext } from "@/lib/strategic-context/api-client";
import { isContextId } from "@/lib/strategic-context/types";

export const metadata: Metadata = {
  title: "Capacity check · The Anti-Roadmap",
  // The context id in the URL is the only key to it until accounts exist.
  robots: { index: false, follow: false },
};

export default async function CapacityPage({ params }: PageProps<"/intake/[contextId]/capacity">) {
  const { contextId } = await params;
  if (!isContextId(contextId)) notFound();

  const result = await getStrategicContext(contextId);
  if (!result.ok) {
    if (result.kind === "not_found") notFound();
    return <Heading title="We couldn't load this context." intro={result.message} />;
  }

  const context = result.data;
  if (context.status !== "confirmed") {
    return (
      <>
        <Heading
          title="Confirm your context first."
          intro="The capacity check uses your confirmed weekly hours. This context is still a draft."
        />
        <Link
          href={`/intake/${context.id}`}
          className="mt-8 inline-flex items-center justify-center rounded-full border border-ink/20 px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-ink/50"
        >
          Review and confirm the draft
        </Link>
      </>
    );
  }

  return (
    <>
      <Heading
        title="Does a new commitment fit this week?"
        intro={`Using your confirmed capacity of ${context.details.weekly_capacity_hours} hours a week. List what you have already committed to, then the new work you are considering.`}
      />
      <p className="mt-4 inline-flex rounded-full bg-white/70 px-3 py-1.5 text-sm text-slate ring-1 ring-charcoal/[0.06]">
        Your goal: {context.details.primary_goal}
      </p>
      <div className="mt-10">
        <CapacityForm contextId={context.id} contextVersion={context.version} />
      </div>
      <Link href={`/intake/${context.id}`} className="mt-12 inline-block text-sm text-muted underline underline-offset-4 hover:text-ink">
        Back to the confirmed context
      </Link>
    </>
  );
}

function Heading({ title, intro }: { title: string; intro: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold text-electric-ink">Capacity check · no AI</p>
      <h1 className="mt-3 text-4xl font-semibold leading-[1.05] tracking-[-0.032em] text-charcoal sm:text-5xl">{title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-slate">{intro}</p>
    </div>
  );
}
