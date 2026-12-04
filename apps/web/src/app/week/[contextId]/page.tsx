import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { btnSecondary, Eyebrow } from "@/components/demo/ui";
import { MondaySort } from "@/components/week/monday-sort";
import { modelDisplayName } from "@/lib/review/present";
import { getAiStatus, getStrategicContext } from "@/lib/strategic-context/api-client";
import { isContextId } from "@/lib/strategic-context/types";

export const metadata: Metadata = { title: "Monday Sort" };

/**
 * The Monday Sort, against a confirmed setup: its main goal and weekly hours come from
 * the founder's confirmed context, so they are entered once, not on every Monday.
 */
export default async function WeekPage({ params }: PageProps<"/week/[contextId]">) {
  const { contextId } = await params;
  if (!isContextId(contextId)) notFound();

  const [result, ai] = await Promise.all([getStrategicContext(contextId), getAiStatus()]);
  if (!result.ok) {
    if (result.kind === "not_found") notFound();
    return <Heading title="We couldn't load your setup." intro={result.message} />;
  }
  const context = result.data;
  if (context.status !== "confirmed") {
    return (
      <Heading
        title="Confirm your setup first."
        intro="The Monday Sort plans your week against your confirmed goal and weekly hours. This setup is still a draft."
      >
        <Link href={`/intake/${context.id}`} className={`${btnSecondary} mt-8`}>
          Check and confirm my setup
        </Link>
      </Heading>
    );
  }

  const d = context.details;
  return (
    <>
      <Heading
        title="Too much to do? Let's find a week that fits."
        intro="Pour in everything competing for your time. See how far over your hours it goes, then sort it into This week, Later and Drop. The AI suggests; you decide."
      >
        <dl className="mt-6 flex flex-wrap gap-2 text-sm">
          <Fact label="Your North Star">{d.primary_goal}</Fact>
          <Fact label="Hours this week">{d.weekly_capacity_hours}</Fact>
          <Link href={`/intake/${context.id}`} className="self-center text-sm text-quiet underline underline-offset-4 hover:text-charcoal">
            Change these
          </Link>
        </dl>
      </Heading>
      <MondaySort
        contextId={context.id}
        contextVersion={context.version}
        capacityHours={d.weekly_capacity_hours}
        modelName={ai.ok && ai.data.model ? modelDisplayName(ai.data.model) : null}
        aiConfigured={ai.ok ? ai.data.configured : null}
      />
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
    <div className="mx-auto w-full max-w-6xl px-5 pt-32 sm:px-8 sm:pt-36">
      <Eyebrow>Monday Sort</Eyebrow>
      <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-[1.02] tracking-tight text-charcoal sm:text-6xl">{title}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate">{intro}</p>
      {children}
    </div>
  );
}
