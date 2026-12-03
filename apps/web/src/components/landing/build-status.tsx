import Link from "next/link";

import { buildStatus } from "@/content/landing";
import { SectionHeading } from "./section-heading";
import { StatusPill } from "./status-pill";

export function BuildStatusSection() {
  return (
    <section aria-labelledby="status-title" id="status" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <SectionHeading
          id="status-title"
          eyebrow="Build status"
          title="What exists today, and what doesn't."
          intro="Milestone 2 is under way. You can now record and confirm your strategic context. No AI features are live yet, and nothing analyses your data."
        />
        <ul className="mt-12 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white/60">
          {buildStatus.map((item) => (
            <li
              key={item.label}
              className="flex flex-col gap-2 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
            >
              <div>
                <p className="font-medium text-ink">{item.label}</p>
                <p className="mt-1 text-sm text-ink-soft">{item.detail}</p>
              </div>
              <StatusPill status={item.status} />
            </li>
          ))}
        </ul>
        <Link
          href="/intake"
          className="mt-8 inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-ink-soft"
        >
          Try the founder intake
        </Link>
      </div>
    </section>
  );
}
