import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { btnSecondary, Icon } from "@/components/demo/ui";
import { HeroVisual } from "@/components/three/hero-visual";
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
      <Heading title="Too much to do? Let's find a week that fits." visual>
        <ul className="mt-6 flex flex-wrap items-center gap-2" aria-label="Where tasks can go">
          <li className="inline-flex items-center gap-1.5 rounded-full bg-go px-3.5 py-1.5 text-sm font-bold text-white">
            <Icon name="calendar" className="size-3.5" /> This week
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full bg-sun px-3.5 py-1.5 text-sm font-bold text-charcoal">
            <Icon name="clock" className="size-3.5" /> Later
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full bg-cut px-3.5 py-1.5 text-sm font-bold text-white">
            <Icon name="x" className="size-3.5" /> Drop
          </li>
          <li className="ml-1 text-white/60">You decide.</li>
        </ul>
        <div className="mt-8 flex flex-wrap items-center gap-2 text-sm">
          <dl className="contents">
            <Fact label="Your goal" icon="target">{d.primary_goal}</Fact>
            <Fact label="Hours this week" icon="clock">{d.weekly_capacity_hours} h</Fact>
          </dl>
          <Link href={`/intake/${context.id}`} className="ml-1 text-sm text-white/70 underline underline-offset-4 hover:text-white">
            Change these
          </Link>
        </div>
      </Heading>
      <MondaySort
        contextId={context.id}
        contextVersion={context.version}
        capacityHours={d.weekly_capacity_hours}
        modelName={ai.ok && ai.data.model ? modelDisplayName(ai.data.model) : null}
        aiProvider={ai.ok ? ai.data.provider : null}
        aiConfigured={ai.ok ? ai.data.configured : null}
        goal={d.primary_goal}
        puttingOff={d.putting_off}
      />
    </>
  );
}

function Fact({ label, icon, children }: { label: string; icon: "target" | "clock"; children: ReactNode }) {
  return (
    // dt and dd stay direct children of the group, so the description list is valid.
    <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 rounded-2xl bg-white/[0.07] py-2.5 pl-3 pr-5 ring-1 ring-white/10 backdrop-blur">
      <span aria-hidden className="row-span-2 grid size-8 place-items-center rounded-xl bg-electric/15">
        <Icon name={icon} className="size-4 text-electric" />
      </span>
      <dt className="text-xs font-medium text-white/60">{label}</dt>
      <dd className="font-semibold text-white">{children}</dd>
    </div>
  );
}

/** A dark panel like the home hero, so the Monday Sort opens in the same style. */
function Heading({
  title,
  intro,
  children,
  visual = false,
}: {
  title: string;
  intro?: string;
  children?: ReactNode;
  /** The 3D week box beside the title (decorative; the page's own box shows the data). */
  visual?: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 pt-24 sm:px-8 sm:pt-32">
      <section className="relative overflow-hidden rounded-[32px] bg-[#07090b] px-6 py-9 text-white sm:rounded-[36px] sm:px-12 sm:py-14">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1.2px)] bg-[length:14px_14px]" />
        <div aria-hidden className="absolute -right-20 -top-28 size-[26rem] rounded-full bg-electric/25 blur-[110px]" />
        <div aria-hidden className="absolute -bottom-36 right-1/3 size-80 rounded-full bg-sun/15 blur-[110px]" />
        <div aria-hidden className="absolute -bottom-24 -right-10 size-72 rounded-full bg-cut/15 blur-[100px]" />
        {visual ? <HeroVisual caption={false} distance={1.35} className="absolute inset-y-0 -right-6 hidden w-[42%] lg:block" /> : null}
        <div className="relative">
          <p className="kicker text-electric">Monday Sort</p>
          <h1 className={`mt-3 max-w-4xl ${visual ? "lg:max-w-[60%]" : ""} text-[clamp(2.4rem,5.2vw,4.6rem)] font-bold leading-[0.98] tracking-[-0.012em]`}>{title}</h1>
          {intro ? <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/70">{intro}</p> : null}
          {children}
        </div>
      </section>
    </div>
  );
}
