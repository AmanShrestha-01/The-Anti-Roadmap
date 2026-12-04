"use client";

import { useActionState, useRef, useState } from "react";

import { assessCapacityAction, type CapacityState } from "@/app/intake/[contextId]/capacity/actions";
import { FormAlert } from "@/components/intake/form-alert";
import { useFocusFirstInvalid } from "@/components/intake/use-focus-first-invalid";
import { EMPTY_CAPACITY_VALUES, existingField, type CapacityFieldErrors } from "@/lib/capacity/form";
import {
  commitmentLabels,
  DESCRIPTION_LABEL,
  HOURS_LABEL,
  resultAnnouncement,
  STALE_ANNOUNCEMENT,
} from "@/lib/capacity/present";

import { AssessmentResult } from "./assessment-result";

const initialState: CapacityState = { values: null, fieldErrors: {}, message: null, assessment: null, run: 0 };

const inputClass =
  "block w-full rounded-lg border bg-white px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none";
const border = (error: string | undefined) => (error ? "border-error" : "border-line");

function ErrorText({ id, error }: { id: string; error: string | undefined }) {
  if (!error) return null;
  return (
    <p id={`${id}-error`} className="mt-1 text-sm font-medium text-error">
      {error}
    </p>
  );
}

/**
 * One description + hours pair. Each input has a visible label; its accessible name adds
 * the row ("Existing commitment 2: …") so every field is unique out of context, too.
 * The browser checks nothing: every rule is the API's.
 */
function CommitmentRow({
  descriptionName,
  hoursName,
  row,
  values,
  errors,
}: {
  descriptionName: string;
  hoursName: string;
  row: number | "proposal";
  values: { description: string; hours: string };
  errors: CapacityFieldErrors;
}) {
  const dError = errors[descriptionName];
  const hError = errors[hoursName];
  const labels = commitmentLabels(row);
  const labelClass = "mb-1 block text-xs font-medium text-ink-soft";
  return (
    <fieldset className="grid grid-cols-[1fr_7rem] gap-x-3">
      <legend className="sr-only">{labels.group}</legend>
      <div>
        <label htmlFor={descriptionName} className={labelClass}>
          <span className="sr-only">{labels.group}: </span>
          {DESCRIPTION_LABEL}
        </label>
        <input
          id={descriptionName}
          name={descriptionName}
          type="text"
          defaultValue={values.description}
          aria-invalid={dError ? true : undefined}
          aria-describedby={dError ? `${descriptionName}-error` : undefined}
          className={`${inputClass} ${border(dError)}`}
        />
        <ErrorText id={descriptionName} error={dError} />
      </div>
      <div>
        <label htmlFor={hoursName} className={labelClass}>
          <span className="sr-only">{labels.group}: </span>
          {HOURS_LABEL}
        </label>
        <input
          id={hoursName}
          name={hoursName}
          type="text"
          inputMode="decimal"
          defaultValue={values.hours}
          aria-invalid={hError ? true : undefined}
          aria-describedby={hError ? `${hoursName}-error` : undefined}
          className={`${inputClass} ${border(hError)}`}
        />
        <ErrorText id={hoursName} error={hError} />
      </div>
    </fieldset>
  );
}

export function CapacityForm({ contextId, contextVersion }: { contextId: string; contextVersion: number }) {
  const [state, formAction, pending] = useActionState(
    assessCapacityAction.bind(null, contextId, contextVersion),
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, state);
  const values = state.values ?? EMPTY_CAPACITY_VALUES;
  const errors = state.fieldErrors;

  // A result describes the inputs it was computed from. Once the founder edits any
  // input, mark it out of date until the next check; a new result clears the mark.
  const [stale, setStale] = useState(false);
  const [shownState, setShownState] = useState(state);
  if (shownState !== state) {
    setShownState(state);
    setStale(false);
  }
  const markStale = () => {
    if (state.assessment && !stale) setStale(true);
  };

  // Always in the page, so screen readers announce changes to it. A no-break space on
  // alternate runs makes a repeated identical result count as a change.
  const announcement = !state.assessment
    ? ""
    : stale
      ? STALE_ANNOUNCEMENT
      : `${resultAnnouncement(state.assessment)}${state.run % 2 ? "\u00a0" : ""}`;

  return (
    <>
      <form
        ref={formRef}
        action={formAction}
        onInput={markStale}
        className="max-w-2xl space-y-10"
        aria-describedby="capacity-status"
      >
        <div>
          <label htmlFor="week" className="text-sm font-medium text-ink">
            Week to check
          </label>
          <p id="week-hint" className="mt-1 text-sm text-muted">
            An ISO week, for example 2026-W49. Every commitment below is planned for this week.
          </p>
          <input
            id="week"
            name="week"
            type="week"
            required
            defaultValue={values.week}
            aria-invalid={errors.week ? true : undefined}
            aria-describedby={["week-hint", errors.week ? "week-error" : ""].filter(Boolean).join(" ")}
            className={`mt-2 max-w-xs ${inputClass} ${border(errors.week)}`}
          />
          <ErrorText id="week" error={errors.week} />
        </div>

        <fieldset className="space-y-3">
          <legend className="font-display font-semibold text-2xl text-ink">Already committed this week</legend>
          <p className="text-sm text-muted">
            Up to {values.existing.length} items. Leave hours blank if you have no estimate; leave a row
            empty to skip it. Hours are in quarter steps, for example 1.5 or 2.25.
          </p>
          {values.existing.map((row, i) => (
            <CommitmentRow
              key={i}
              row={i}
              descriptionName={existingField("description", i)}
              hoursName={existingField("hours", i)}
              values={row}
              errors={errors}
            />
          ))}
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-display font-semibold text-2xl text-ink">The new commitment you are considering</legend>
          <CommitmentRow
            row="proposal"
            descriptionName="proposal_description"
            hoursName="proposal_hours"
            values={values.proposal}
            errors={errors}
          />
        </fieldset>

        <div id="capacity-status" className="space-y-4">
          <FormAlert message={state.message} />
          <button
            type="submit"
            disabled={pending}
            className="inline-flex w-full items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-ink-soft disabled:opacity-60 sm:w-auto"
          >
            {pending ? "Checking…" : "Check capacity"}
          </button>
          <p className="text-sm text-muted">
            This only calculates. Nothing is saved and none of your commitments are changed.
          </p>
        </div>
      </form>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {state.assessment ? <AssessmentResult assessment={state.assessment} stale={stale} /> : null}
    </>
  );
}
