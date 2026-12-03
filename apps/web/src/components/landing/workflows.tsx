import { workflows } from "@/content/landing";
import { SectionHeading } from "./section-heading";
import { StatusPill } from "./status-pill";

export function Workflows() {
  return (
    <section
      aria-labelledby="workflows-title"
      id="workflows"
      className="scroll-mt-20 border-t border-line bg-paper-2"
    >
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <SectionHeading
          id="workflows-title"
          eyebrow="Two workflows"
          title="A weekly habit, and a second opinion on demand."
          intro="Before either workflow runs, you will describe your company, goals, direction and constraints. The AI will ask clarifying questions, and you will confirm the strategic context it reasons from."
        />
        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          {workflows.map((workflow, index) => (
            <article
              key={workflow.id}
              aria-labelledby={`workflow-${workflow.id}`}
              className="flex flex-col rounded-2xl border border-line bg-paper p-7 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
                  Workflow {index + 1} · {workflow.trigger}
                </p>
                <StatusPill status={workflow.status} />
              </div>
              <h3 id={`workflow-${workflow.id}`} className="mt-4 font-display text-3xl text-ink">
                {workflow.name}
              </h3>
              <p className="mt-3 leading-relaxed text-ink-soft">{workflow.summary}</p>
              <ol className="mt-7 space-y-3">
                {workflow.steps.map((step, stepIndex) => (
                  <li key={step} className="flex gap-4">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-line font-mono text-xs text-ink">
                      {stepIndex + 1}
                    </span>
                    <span className="pt-0.5 text-ink-soft">{step}</span>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
