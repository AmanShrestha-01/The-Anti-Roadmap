import { demoScenario } from "@/content/landing";
import { VerdictBadge } from "./verdict-badge";

/**
 * A static illustration of the recommendation format, filled with the demo
 * scenario's inputs only. It performs no calculation: capacity impact, verdict and
 * reasoning are deliberately left empty because no analysis runs on this page.
 */
export function DecisionPreview() {
  return (
    <figure
      aria-labelledby="preview-caption"
      className="relative rounded-2xl border border-line bg-white/70 p-5 shadow-[0_1px_0_rgba(23,21,15,0.04),0_24px_48px_-24px_rgba(23,21,15,0.25)] sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
          New commitment review
        </p>
        <span className="rounded-full border border-dashed border-muted/60 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
          Static example
        </span>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div>
          <dt className="text-muted">Company</dt>
          <dd className="font-medium text-ink">{demoScenario.company}</dd>
        </div>
        <div>
          <dt className="text-muted">Current goal</dt>
          <dd className="font-medium text-ink">{demoScenario.goal}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-muted">Proposal</dt>
          <dd className="font-medium text-ink">{demoScenario.proposal}</dd>
        </div>
      </dl>

      <div className="mt-5 rounded-xl bg-paper-2 p-4">
        <dl className="grid grid-cols-2 gap-x-4 text-sm">
          <div>
            <dt className="text-ink-soft">Weekly capacity</dt>
            <dd className="mt-0.5 font-mono text-ink">{demoScenario.weeklyCapacity}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Proposal estimate</dt>
            <dd className="mt-0.5 font-mono text-ink">{demoScenario.proposalEstimate}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted">
          Capacity impact: not calculated. The API will compute it in a later milestone.
        </p>
      </div>

      <div className="mt-5">
        <p className="text-sm text-muted">Verdict</p>
        <div className="mt-2 flex flex-wrap gap-2" aria-label="Possible verdicts, none selected">
          <VerdictBadge verdict="DO" muted />
          <VerdictBadge verdict="DEFER" muted />
          <VerdictBadge verdict="DROP" muted />
        </div>
      </div>

      <ul className="mt-5 divide-y divide-line border-y border-line text-sm">
        {["Evidence", "Uncertainty", "Opportunity cost"].map((field) => (
          <li key={field} className="flex items-center justify-between py-2.5">
            <span className="text-ink-soft">{field}</span>
            <span aria-hidden className="h-2 w-24 rounded-full bg-line/70" />
          </li>
        ))}
        <li className="flex items-center justify-between py-2.5">
          <span className="text-ink-soft">Founder approval</span>
          <span className="font-mono text-xs uppercase tracking-wider text-ink">Required</span>
        </li>
      </ul>

      <figcaption id="preview-caption" className="mt-4 text-xs leading-relaxed text-muted">
        The shape of a future recommendation, using the fictional LaunchPad AI demo inputs. No
        analysis runs here; verdicts arrive in a later milestone.
      </figcaption>
    </figure>
  );
}
