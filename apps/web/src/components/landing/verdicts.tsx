import { recommendationParts, verdicts } from "@/content/landing";
import { SectionHeading } from "./section-heading";
import { VerdictBadge } from "./verdict-badge";

export function Verdicts() {
  return (
    <section aria-labelledby="verdicts-title" id="verdicts" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <SectionHeading
          id="verdicts-title"
          eyebrow="The output"
          title="Three possible answers. Each one has to show its work."
        />
        <ul className="mt-14 grid gap-6 md:grid-cols-3">
          {verdicts.map((item) => (
            <li key={item.verdict} className="rounded-2xl border border-line bg-white/60 p-7">
              <VerdictBadge verdict={item.verdict} />
              <p className="mt-5 leading-relaxed text-ink-soft">{item.meaning}</p>
            </li>
          ))}
        </ul>

        <div className="mt-16 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <p className="max-w-sm font-display text-3xl leading-tight text-ink">
            Every recommendation will carry four things.
          </p>
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {recommendationParts.map((part) => (
              <div key={part.title} className="border-t border-ink pt-4">
                <dt className="font-semibold text-ink">{part.title}</dt>
                <dd className="mt-2 leading-relaxed text-ink-soft">{part.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
