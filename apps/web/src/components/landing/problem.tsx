import { problems } from "@/content/landing";
import { SectionHeading } from "./section-heading";

export function Problem() {
  return (
    <section aria-labelledby="problem-title" id="problem" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <SectionHeading
          id="problem-title"
          eyebrow="Why it exists"
          title="Founders rarely fail from too few ideas."
          intro="They stall because too many good-sounding commitments compete for the same few hours. Most tools help you plan more. This one helps you decide what to stop."
        />
        <ol className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
          {problems.map((problem, index) => (
            <li key={problem.title} className="bg-paper p-7">
              <span className="font-mono text-xs text-muted">0{index + 1}</span>
              <h3 className="mt-4 text-lg font-semibold text-ink">{problem.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{problem.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
