import { resultRows } from "@/lib/capacity/present";
import type { CapacityAssessment } from "@/lib/capacity/types";

/** Display only: every number here was computed by the API. Text is rendered as text. */

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h3 className="font-mono text-xs uppercase tracking-wider text-muted">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-soft">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export function AssessmentResult({ assessment, stale }: { assessment: CapacityAssessment; stale: boolean }) {
  const f = assessment.figures;
  const rows = resultRows(assessment);

  // Announcements come from the form's persistent status region, which is always in
  // the page; a live region that appears together with its content is often missed.
  return (
    <section
      aria-labelledby="result-heading"
      aria-describedby={stale ? "result-stale" : undefined}
      className={`mt-14 max-w-2xl rounded-2xl border bg-white/70 p-6 ${stale ? "border-dashed border-ink/30" : "border-line"}`}
    >
      {stale ? (
        <p
          id="result-stale"
          className="mb-5 rounded-xl border border-ink/20 bg-paper-2 px-4 py-3 text-sm font-medium text-ink"
        >
          Out of date: you changed the inputs. These figures describe the previous inputs. Check
          capacity again to update them.
        </p>
      ) : null}
      <div className={stale ? "opacity-60" : undefined}>
      <p className="font-mono text-xs uppercase tracking-wider text-muted">
        Week {assessment.week} · context version {assessment.context.version} · {f.completeness} information
      </p>
      <h2 id="result-heading" className="mt-3 font-display font-semibold text-3xl text-ink">
        {stale ? "Capacity facts (out of date)" : "Capacity facts"}
      </h2>
      <dl className="mt-6 divide-y divide-line text-sm">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-6 py-2.5">
            <dt className="text-ink-soft">{label}</dt>
            <dd className="text-right font-mono text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 space-y-6">
        <List title="How this was worked out" items={assessment.explanation} />
        <List
          title="No estimate given"
          items={assessment.unestimated.map((id) => {
            const c = [...assessment.existing, assessment.proposal].find((x) => x.id === id);
            return c ? c.description : id;
          })}
        />
        <List title="Assumptions" items={assessment.assumptions} />
        <List title="Not assessed here" items={assessment.not_assessed} />
      </div>

      <p className="mt-8 rounded-xl border border-line bg-paper-2 px-4 py-3 text-sm text-ink-soft">
        These are facts from your own numbers, not a recommendation. No DO / DEFER / DROP verdict is
        made, nothing was saved, and your commitments were not changed. What to do is your decision.
      </p>
      </div>
    </section>
  );
}
