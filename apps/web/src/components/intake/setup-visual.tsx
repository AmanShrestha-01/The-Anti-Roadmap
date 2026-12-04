"use client";

import { AgentIcon, AGENT_ORDER, agentTag } from "@/components/agents/agents";
import { DotField } from "@/components/visual/dot-field";
import { REVIEWERS, type ReviewerRole } from "@/lib/review/present";

/**
 * The dark panel beside the setup form: the week box as a turning dot-matrix form and
 * the four AI agents who will use these answers. Decorative plus names; no data.
 */
export function SetupVisual({ active = null }: { active?: ReviewerRole | null }) {
  return (
    <aside className="relative overflow-hidden rounded-[32px] bg-[#07090b] p-6 text-white sm:p-8">
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1.2px)] bg-[length:7px_7px]" aria-hidden />
      <div aria-hidden className="absolute -right-24 -top-24 size-80 rounded-full bg-electric/15 blur-[90px]" />
      <div className="relative flex justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-white/45">
        <span>Your company</span>
        <span>{active ? `${REVIEWERS[active].name} (${REVIEWERS[active].role}) is listening` : "Your AI agents"}</span>
      </div>
      <DotField shape="blob" cell={5} size={0.78} className="relative -mx-6 my-2 h-64 sm:-mx-8 sm:h-72" speed={0.8} />
      <p className="relative text-2xl font-semibold tracking-tight">Your AI agents read this first.</p>
      <ul className="relative mt-5 space-y-2.5">
        {AGENT_ORDER.map((role) => (
          <li
            key={role}
            className={`flex items-center gap-3 rounded-2xl p-2.5 ring-1 transition-all duration-500 ${
              active === role ? "bg-white/[0.12] ring-electric/70 shadow-[0_0_30px_rgba(28,207,106,0.25)]" : "bg-white/[0.04] ring-white/10 opacity-70"
            }`}
          >
            <AgentIcon role={role} className="size-9" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">
                {REVIEWERS[role].name} <span className="font-medium text-white/60">· {REVIEWERS[role].role}</span>
              </span>
              <span className="block text-xs text-white/55">{REVIEWERS[role].job}</span>
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-electric">{agentTag(role)}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
