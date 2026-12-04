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
  "mt-2.5 block w-full rounded-2xl border-2 bg-shell/60 px-4 py-3 text-lg font-semibold text-charcoal transition-[border-color,box-shadow,background-color] duration-200 placeholder:font-medium placeholder:text-quiet/60 hover:border-charcoal/25 focus:border-electric focus:bg-white focus:shadow-[0_0_0_5px_rgba(28,207,106,0.15)] focus:outline-none disabled:opacity-60";

function borderFor(error: string | undefined) {
  return error ? "border-error" : "border-charcoal/10";
}

const legendClass = "flex items-center gap-2.5 text-2xl font-bold tracking-[-0.02em] text-charcoal";
const sectionClass = "rounded-[28px] bg-white p-6 ring-1 ring-charcoal/[0.06] sm:p-8";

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
      <label htmlFor={name} className="flex items-baseline justify-between gap-3 text-[15px] font-bold text-charcoal">
        {label}
        {optional ? <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-quiet">Optional</span> : null}
      </label>
      {hint ? (
        <p id={hintId} className="mt-1 text-sm text-quiet">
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
    <div className="space-y-6">
      <div className={sectionClass}>
      <fieldset className="space-y-6">
        <legend className={legendClass}>Your company</legend>
        <Field name="company_name" label="What is your company called?" error={errors.company_name}>
          {(d) => <input type="text" required autoComplete="organization" {...common("company_name", d)} />}
        </Field>
        <Field
          name="product_description"
          label="What do you make, and who is it for?"
          hint="One sentence is enough."
          error={errors.product_description}
        >
          {(d) => <textarea rows={3} required {...common("product_description", d)} />}
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <fieldset
            className="sm:col-span-2"
            aria-describedby={errors.stage ? "stage-error" : undefined}
            data-invalid={errors.stage ? "true" : undefined}
          >
            <legend className="text-[15px] font-bold text-charcoal">How far along are you?</legend>
            {/* Radios, not a <select>: React resets the form after an action, and a reset
                <select> loses the choice, while radios restore their defaultChecked. */}
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STAGES.map((stage, index) => (
                <label
                  key={stage}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border-2 bg-white px-3 py-2.5 text-sm font-bold text-charcoal transition-colors hover:border-charcoal/30 has-[:checked]:border-electric has-[:checked]:bg-electric-soft ${borderFor(errors.stage)}`}
                >
                  <input
                    type="radio"
                    name="stage"
                    value={stage}
                    required
                    defaultChecked={values.stage === stage}
                    id={index === 0 ? "stage" : undefined}
                    className="accent-electric"
                  />
                  <span>
                    {STAGE_LABELS[stage]}
                    <span className="block text-xs font-normal text-quiet">{STAGE_HINTS[stage]}</span>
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
          <Field name="team_size" label="How many people work on it, you included?" error={errors.team_size}>
            {(d) => <input type="number" inputMode="numeric" step={1} required {...common("team_size", d)} />}
          </Field>
        </div>
      </fieldset>
      </div>

      <div className={sectionClass}>
      <fieldset className="space-y-6">
        <legend className={legendClass}>Your goal</legend>
        <Field
          name="primary_goal"
          label="What is the one thing you need to get done next?"
          hint="Something you can count, like “20 paying users”."
          error={errors.primary_goal}
        >
          {(d) => <input type="text" required {...common("primary_goal", d)} />}
        </Field>
        <Field name="goal_deadline" label="By when?" optional error={errors.goal_deadline}>
          {(d) => <input type="date" {...common("goal_deadline", d)} />}
        </Field>
        <Field
          name="secondary_goals"
          label="Anything else you want to get done?"
          hint="One per line, up to three."
          optional
          error={errors.secondary_goals}
        >
          {(d) => <textarea rows={3} {...common("secondary_goals", d)} />}
        </Field>
      </fieldset>
      </div>

      <div className={sectionClass}>
      <fieldset className="space-y-6">
        <legend className={legendClass}>Your time and your rules</legend>
        <Field
          name="weekly_capacity_hours"
          label="How many hours a week do you really have for it?"
          hint="Be honest. Whole hours."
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
          label="Is there anything you have decided not to do?"
          hint="One per line, up to five. Like “No paid ads”."
          optional
          error={errors.constraints}
        >
          {(d) => <textarea rows={4} {...common("constraints", d)} />}
        </Field>
      </fieldset>
      </div>
    </div>
  );
}
