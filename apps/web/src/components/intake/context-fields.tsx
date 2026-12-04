import type { ReactNode } from "react";

import {
  STAGES,
  STAGE_HINTS,
  STAGE_LABELS,
  type FieldErrors,
  type FieldName,
  type FormValues,
} from "@/lib/strategic-context/types";

const inputClass =
  "mt-2 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-base text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none disabled:opacity-60";

function borderFor(error: string | undefined) {
  return error ? "border-error" : "border-line";
}

type FieldProps = {
  name: FieldName;
  label: string;
  hint?: string;
  optional?: boolean;
  error?: string;
  children: (describedBy: string | undefined) => ReactNode;
};

function Field({ name, label, hint, optional, error, children }: FieldProps) {
  const hintId = hint ? `${name}-hint` : undefined;
  const errorId = error ? `${name}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={name} className="flex items-baseline justify-between gap-3 text-sm font-medium text-ink">
        {label}
        {optional ? <span className="text-xs font-normal text-muted">Optional</span> : null}
      </label>
      {hint ? (
        <p id={hintId} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {children(describedBy)}
      {error ? (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type ContextFieldsProps = {
  values: FormValues;
  errors: FieldErrors;
};

/**
 * The strategic context inputs, shared by the intake form and the draft editor. The
 * browser only checks that required fields are filled; every other rule is the API's.
 */
export function ContextFields({ values, errors }: ContextFieldsProps) {
  const common = (name: FieldName, describedBy: string | undefined) => ({
    id: name,
    name,
    defaultValue: values[name],
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": describedBy,
    className: `${inputClass} ${borderFor(errors[name])}`,
  });

  return (
    <div className="space-y-10">
      <fieldset className="space-y-6">
        <legend className="font-display font-semibold text-2xl text-ink">Your startup</legend>
        <Field name="company_name" label="Company name" error={errors.company_name}>
          {(d) => <input type="text" required autoComplete="organization" {...common("company_name", d)} />}
        </Field>
        <Field
          name="product_description"
          label="What are you building?"
          hint="One or two sentences: what it is and who it is for. For example: “An app that helps dog walkers book clients.”"
          error={errors.product_description}
        >
          {(d) => <textarea rows={3} required {...common("product_description", d)} />}
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <fieldset
            aria-describedby={errors.stage ? "stage-error" : undefined}
            data-invalid={errors.stage ? "true" : undefined}
          >
            <legend className="text-sm font-medium text-ink">How far along are you?</legend>
            {/* Radios, not a <select>: React resets the form after an action, and a reset
                <select> loses the choice, while radios restore their defaultChecked. */}
            <div className="mt-2 grid grid-cols-2 gap-2">
              {STAGES.map((stage, index) => (
                <label
                  key={stage}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border bg-white px-3 py-2.5 text-sm text-ink has-[:checked]:border-ink has-[:checked]:bg-paper-2 ${borderFor(errors.stage)}`}
                >
                  <input
                    type="radio"
                    name="stage"
                    value={stage}
                    required
                    defaultChecked={values.stage === stage}
                    id={index === 0 ? "stage" : undefined}
                    className="accent-ink"
                  />
                  <span>
                    {STAGE_LABELS[stage]}
                    <span className="block text-xs text-muted">{STAGE_HINTS[stage]}</span>
                  </span>
                </label>
              ))}
            </div>
            {errors.stage ? (
              <p id="stage-error" className="mt-1.5 text-sm font-medium text-error">
                {errors.stage}
              </p>
            ) : null}
          </fieldset>
          <Field name="team_size" label="How many people work on it, including you?" error={errors.team_size}>
            {(d) => <input type="number" inputMode="numeric" step={1} required {...common("team_size", d)} />}
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-6">
        <legend className="font-display font-semibold text-2xl text-ink">Your goal</legend>
        <Field
          name="primary_goal"
          label="What is the one thing you most need to achieve next?"
          hint="Something you can count. For example “20 beta users” or “first paying customer”. Every idea is judged against this."
          error={errors.primary_goal}
        >
          {(d) => <input type="text" required {...common("primary_goal", d)} />}
        </Field>
        <Field name="goal_deadline" label="By when?" optional error={errors.goal_deadline}>
          {(d) => <input type="date" {...common("goal_deadline", d)} />}
        </Field>
        <Field
          name="secondary_goals"
          label="Anything else you are aiming for?"
          hint="One per line, up to three. Smaller goals that matter less than the main one."
          optional
          error={errors.secondary_goals}
        >
          {(d) => <textarea rows={3} {...common("secondary_goals", d)} />}
        </Field>
      </fieldset>

      <fieldset className="space-y-6">
        <legend className="font-display font-semibold text-2xl text-ink">Your time and limits</legend>
        <Field
          name="weekly_capacity_hours"
          label="How many hours a week can you really give it?"
          hint="Be honest: count only the time you actually have in a normal week, after a job, classes or family. Whole hours."
          error={errors.weekly_capacity_hours}
        >
          {(d) => (
            <input
              type="number"
              inputMode="numeric"
              step={1}
              required
              {...common("weekly_capacity_hours", d)}
            />
          )}
        </Field>
        <Field
          name="constraints"
          label="Any rules or limits you have set?"
          hint="Things you won't or can't do, one per line, up to five. For example “No paid ads before launch”."
          optional
          error={errors.constraints}
        >
          {(d) => <textarea rows={4} {...common("constraints", d)} />}
        </Field>
      </fieldset>
    </div>
  );
}
