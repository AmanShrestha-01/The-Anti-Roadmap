"use client";

import { Icon, type IconName } from "@/components/demo/ui";
import { DotField, type DotShape } from "@/components/visual/dot-field";
import { REVIEWERS, type ReviewerRole } from "@/lib/review/present";

/**
 * The four AI agents, the same everywhere: an icon, a colour and a dot-matrix form each.
 * All four are roles played by one model; the UI says "AI agent" so nobody mistakes them
 * for people.
 */

export const AGENT_ORDER: readonly ReviewerRole[] = ["analyst", "strategist", "skeptic", "verifier"];

export const AGENT_ICON: Record<ReviewerRole, IconName> = {
  analyst: "chart",
  strategist: "compass",
  skeptic: "question",
  verifier: "shield",
};

/** One distinct colour per agent, so each is easy to tell apart. */
export const AGENT_TONE: Record<ReviewerRole, string> = {
  analyst: "bg-[#3d6fe6] text-white",
  strategist: "bg-electric text-charcoal",
  skeptic: "bg-[#d23b2f] text-white",
  verifier: "bg-sun text-charcoal",
};

export const AGENT_SHAPE: Record<ReviewerRole, DotShape> = {
  analyst: "box",
  strategist: "torus",
  skeptic: "octa",
  verifier: "blob",
};

/** "AGENT 01" and so on. */
export const agentTag = (role: ReviewerRole) => `Agent 0${AGENT_ORDER.indexOf(role) + 1}`;

export function AgentIcon({ role, className = "size-10" }: { role: ReviewerRole; className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl ${AGENT_TONE[role]} ${className}`} aria-hidden>
      <Icon name={AGENT_ICON[role]} className="size-[55%]" />
    </span>
  );
}

/** A dark agent card with its own turning form. */
export function AgentCard({ role }: { role: ReviewerRole }) {
  const r = REVIEWERS[role];
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[28px] bg-[#07090b] p-6 text-white ring-1 ring-white/10 transition-transform duration-500">
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1.2px)] bg-[length:6px_6px]" aria-hidden />
      <div className="relative flex items-center justify-between">
        <AgentIcon role={role} />
        <span className="rounded-full border border-white/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/60">
          {agentTag(role)}
        </span>
      </div>
      <DotField shape={AGENT_SHAPE[role]} cell={5} size={0.78} className="relative -mx-6 my-2 h-52" speed={0.8} />
      <p className="relative font-mono text-[10px] uppercase tracking-[0.18em] text-electric">AI agent · {r.role}</p>
      <h3 className="relative mt-1 text-3xl font-semibold tracking-tight">{r.name}</h3>
      <p className="relative mt-1 text-white/65">{r.job[0].toUpperCase() + r.job.slice(1)}.</p>
    </article>
  );
}
