"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

import { AGENT_ORDER, AgentIcon } from "@/components/agents/agents";
import { Icon, type IconName } from "@/components/demo/ui";
import { agentWithRole, type ReviewerRole } from "@/lib/review/present";
import type { GoalImpact, WeekSort } from "@/lib/week-plan/types";

/**
 * The Monday Sort's AI team, shown honestly (ADR-029): while the sort runs, the four
 * agents and the code check that follow each other; once it is back, what each one
 * actually wrote, in the order they ran. Model text is rendered as text, never HTML.
 */

export const IMPACT_LOOK: Record<GoalImpact, { label: string; className: string; icon: IconName }> = {
  direct: { label: "Moves the goal", className: "bg-go-soft text-go ring-go/25", icon: "target" },
  indirect: { label: "Helps indirectly", className: "bg-lavender-soft text-[#0f7f6e] ring-lavender/50", icon: "layers" },
  none: { label: "Doesn't move the goal now", className: "bg-shell text-quiet ring-charcoal/10", icon: "minus" },
};

export function ImpactChip({ impact }: { impact: GoalImpact }) {
  const look = IMPACT_LOOK[impact];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${look.className}`}>
      <Icon name={look.icon} className="size-3" />
      {look.label}
    </span>
  );
}

const DOING: Record<ReviewerRole, string> = {
  analyst: "reads the load",
  strategist: "links each task to your goal",
  skeptic: "argues for doing less",
  verifier: "checks the answer",
};

/** While the sort runs: who takes part, in order. It does not claim which step is live. */
export function SortThinking({ modelOn, elapsed }: { modelOn: string; elapsed: number }) {
  return (
    <div className="mt-5 rounded-[24px] bg-white/70 p-5 ring-1 ring-charcoal/[0.07] backdrop-blur-xl" aria-live="polite">
      <p className="font-semibold text-charcoal">Your 4 AI agents are taking turns on {modelOn}.</p>
      <p className="mt-0.5 text-sm text-quiet">
        Each one reads what the last one wrote. Usually about a minute.{" "}
        <span aria-hidden className="font-mono tabular-nums">
          {elapsed} s
        </span>
      </p>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {AGENT_ORDER.map((role, i) => (
          <li key={role} className="flex items-center gap-3 rounded-2xl bg-shell/70 p-2.5">
            <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.6 }}>
              <AgentIcon role={role} className="size-9" />
            </motion.span>
            <span className="text-sm">
              <span className="font-semibold text-charcoal">{agentWithRole(role)}</span> <span className="text-quiet">{DOING[role]}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-quiet">
        <Icon name="lock" className="size-3.5" />
        Then code checks the hours. The AI never does the maths.
      </p>
    </div>
  );
}

/** The proposal's headline: what the week is, and permission to let the rest go. */
export function SortVerdict({ sort, modelOn }: { sort: WeekSort; modelOn: string }) {
  const s = sort.team.strategist;
  return (
    <div className="relative mt-5 overflow-hidden rounded-[28px] bg-white/60 p-5 shadow-[0_24px_48px_-32px_rgba(28,207,106,0.55)] ring-1 ring-go/25 backdrop-blur-xl sm:p-6">
      <div aria-hidden className="absolute -right-10 -top-16 size-48 rounded-full bg-electric/20 blur-[60px]" />
      <p className="relative flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-electric-ink">
        <Icon name="spark" className="size-3.5" />
        Proposed by your 4 AI agents · {modelOn} · you decide
      </p>
      <p className="relative mt-3 text-sm font-semibold text-quiet">This week is for</p>
      <p className="relative text-2xl font-bold tracking-[-0.02em] text-charcoal">{s.focus}</p>
      <p className="relative mt-3 text-charcoal">{sort.summary}</p>
      <p className="relative mt-3 flex gap-2.5 rounded-2xl bg-sun-soft/80 px-4 py-3 text-sm text-charcoal ring-1 ring-sun/40">
        <Icon name="check" className="mt-0.5 size-4 shrink-0 text-defer" />
        <span>
          <strong>Let it go.</strong> {sort.letting_go}
        </span>
      </p>
    </div>
  );
}

function Step({ icon, who, doing, children }: { icon: ReactNode; who: string; doing: string; children: ReactNode }) {
  return (
    <li className="relative flex gap-4">
      <div className="relative z-10 shrink-0">{icon}</div>
      <div className="min-w-0 flex-1 rounded-2xl bg-white/80 p-4 ring-1 ring-charcoal/[0.06]">
        <p className="text-sm">
          <span className="text-xs font-extrabold uppercase tracking-[0.1em] text-charcoal">{who}</span> <span className="text-quiet">{doing}</span>
        </p>
        <div className="mt-2 space-y-2 text-[15px] leading-relaxed text-slate">{children}</div>
      </div>
    </li>
  );
}

function Notes({ items }: { items: { title: string; text: string; extra?: ReactNode }[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="space-y-1.5 border-t border-charcoal/[0.06] pt-2 text-sm">
      {items.map((item) => (
        <li key={item.title} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-semibold text-charcoal">{item.title}</span>
          {item.extra}
          <span className="basis-full text-slate sm:basis-auto">{item.text}</span>
        </li>
      ))}
    </ul>
  );
}

const roleIcon = (role: ReviewerRole) => <AgentIcon role={role} className="size-10" />;

const plainIcon = (name: IconName, tone: string) => (
  <span className={`grid size-10 place-items-center rounded-xl ring-1 ${tone}`}>
    <Icon name={name} className="size-[18px]" />
  </span>
);

/** What each agent wrote, in the order they ran, then what code checked. */
export function SortStory({ sort, titles }: { sort: WeekSort; titles: Record<string, string> }) {
  const { analyst, strategist, skeptic, verifier } = sort.team;
  const title = (id: string) => titles[id] ?? id;
  const concerns = verifier.findings.filter((f) => f.severity !== "info");
  return (
    <section aria-labelledby="team-title" className="mt-6 rounded-[28px] bg-white/50 p-4 ring-1 ring-charcoal/[0.06] backdrop-blur-xl sm:p-6">
      <h3 id="team-title" className="text-xl font-bold tracking-tight text-charcoal">
        How your AI agents got here
      </h3>
      <p className="mt-1 text-sm text-quiet">They ran in this order, each reading what the others wrote. Then code checked the result.</p>
      <ol className="relative mt-5 space-y-3 before:absolute before:bottom-6 before:left-5 before:top-6 before:w-px before:bg-charcoal/10">
        <Step icon={roleIcon("analyst")} who={agentWithRole("analyst")} doing="read the load">
          <p className="font-semibold text-charcoal">{analyst.headline}</p>
          <p>{analyst.load_reading}</p>
          <Notes items={analyst.tasks.map((t) => ({ title: title(t.id), text: t.note }))} />
        </Step>
        <Step icon={roleIcon("strategist")} who={agentWithRole("strategist")} doing="linked each task to your goal">
          <p className="font-semibold text-charcoal">{strategist.headline}</p>
          <Notes
            items={strategist.links.map((l) => ({ title: title(l.id), text: l.why, extra: <ImpactChip impact={l.impact} /> }))}
          />
        </Step>
        <Step icon={roleIcon("skeptic")} who={agentWithRole("skeptic")} doing="argued for doing less">
          <p className="font-semibold text-charcoal">{skeptic.headline}</p>
          <p className="rounded-xl bg-cut-soft/60 px-3 py-2 font-medium text-charcoal">“{skeptic.hard_question}”</p>
          <Notes items={skeptic.cuts.map((c) => ({ title: title(c.id), text: c.case }))} />
        </Step>
        <Step icon={plainIcon("spark", "bg-electric-soft text-electric-ink ring-electric/30")} who="The team" doing="placed every task">
          <p>{sort.summary}</p>
        </Step>
        <Step icon={roleIcon("verifier")} who={agentWithRole("verifier")} doing="checked the answer">
          <p className="flex items-center gap-2 font-semibold text-charcoal">
            <Icon name="check" className="size-4 text-go" />
            Supported by the data
          </p>
          <p>{verifier.summary}</p>
          {concerns.length ? (
            <ul className="space-y-1 text-sm">
              {concerns.map((f) => (
                <li key={f.detail} className="flex gap-2">
                  <Icon name="info" className="mt-0.5 size-3.5 shrink-0 text-defer" />
                  {f.detail}
                </li>
              ))}
            </ul>
          ) : null}
        </Step>
        <Step icon={plainIcon("lock", "bg-charcoal text-white ring-charcoal")} who="Code" doing="checked the maths">
          <ul className="space-y-1 text-sm">
            {sort.checks.map((c) => (
              <li key={c} className="flex gap-2">
                <Icon name="check" className="mt-0.5 size-3.5 shrink-0 text-go" />
                {c}
              </li>
            ))}
          </ul>
          {sort.revisions > 0 ? (
            <p className="text-sm text-quiet">The first answer broke a rule, so the team was sent back once to fix it.</p>
          ) : null}
        </Step>
      </ol>
    </section>
  );
}
