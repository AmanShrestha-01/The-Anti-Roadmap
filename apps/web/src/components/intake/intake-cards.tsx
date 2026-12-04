"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";

import { createDraftAction, type FormState } from "@/app/intake/actions";
import { AgentIcon } from "@/components/agents/agents";
import { EASE, Icon } from "@/components/demo/ui";
import { REVIEWERS } from "@/lib/review/present";
import { cardProblem, firstCardWithError, SETUP_CARDS, SUMMARY_STEP, type SetupCard } from "@/lib/strategic-context/cards";
import { EMPTY_FORM_VALUES, FIELD_NAMES, STAGES, STAGE_HINTS, STAGE_LABELS, type FormValues } from "@/lib/strategic-context/types";

import { FormAlert } from "./form-alert";
import { SetupVisual } from "./setup-visual";

/**
 * Company setup as flash cards: one question at a time, then a summary to check before
 * the draft is created. The answers travel in hidden fields of one form, so the server
 * action and the API's validation are the same as before; nothing here decides what is
 * valid beyond "a required answer is not blank".
 */

const initialState: FormState = { message: null, fieldErrors: {}, values: null, outcomeUnknown: false };

const inputBase =
  "block w-full border-0 border-b-2 border-charcoal/15 bg-transparent px-0 pb-3 pt-2 text-2xl font-medium text-charcoal placeholder:text-quiet/50 focus:border-electric focus:outline-none focus:ring-0 sm:text-3xl";

export function IntakeCards() {
  const [state, formAction, pending] = useActionState(createDraftAction, initialState);
  const [values, setValues] = useState<FormValues>(EMPTY_FORM_VALUES);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [local, setLocal] = useState<string | null>(null);
  const [seen, setSeen] = useState(state);
  // The step last focused; a new step (by the founder or after an error) takes focus.
  const focusedStep = useRef(0);

  // A new result from the server: keep what was typed and go to the first problem.
  if (state !== seen) {
    setSeen(state);
    if (state.values) setValues(state.values);
    const first = firstCardWithError(state.fieldErrors);
    if (first !== null) {
      setDir(-1);
      setStep(first);
    }
  }

  const card: SetupCard | undefined = SETUP_CARDS[step];
  const errors = state.fieldErrors;

  // AnimatePresence mounts the new card only after the old one has left, so the effect
  // only marks focus as due; the card takes it when it mounts (see `takeFocus`).
  const focusDue = useRef(false);
  useEffect(() => {
    if (focusedStep.current === step) return;
    focusedStep.current = step;
    focusDue.current = true;
  }, [step]);

  const takeFocus = (node: HTMLElement | null) => {
    if (!node || !focusDue.current) return;
    focusDue.current = false;
    // The checked stage, else the first one, else the card's own field. The summary has none.
    const target =
      node.querySelector<HTMLElement>('input[name="stage-choice"]:checked') ??
      node.querySelector<HTMLElement>('input[name="stage-choice"], input, textarea');
    target?.focus({ preventScroll: true });
  };

  const go = (next: number) => {
    setLocal(null);
    setDir(next > step ? 1 : -1);
    setStep(Math.max(0, Math.min(SUMMARY_STEP, next)));
  };

  const set = (value: string) => {
    if (!card) return;
    setLocal(null);
    setValues((v) => ({ ...v, [card.name]: value }));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (step === SUMMARY_STEP) return; // the real submission
    event.preventDefault();
    if (!card) return;
    const problem = cardProblem(card, values[card.name]);
    if (problem) {
      setLocal(problem);
      return;
    }
    go(step + 1);
  };

  const fieldError = card ? (local ?? errors[card.name] ?? null) : null;
  const describedBy = card ? [card.hint ? `${card.name}-hint` : null, fieldError ? `${card.name}-error` : null].filter(Boolean).join(" ") || undefined : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
        <form action={formAction} onSubmit={onSubmit} noValidate className="min-w-0" aria-describedby="intake-status">
          {FIELD_NAMES.map((name) => (
            <textarea key={name} name={name} value={values[name]} readOnly hidden aria-hidden tabIndex={-1} />
          ))}

          <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-quiet">Set up your company</p>
          <Progress step={step} onJump={go} errors={errors} />

          <div id="intake-status" className="mt-6 empty:hidden">
            <FormAlert message={state.message} />
          </div>

          <div className="relative mt-6 min-h-[360px]">
            <AnimatePresence mode="wait" initial={false} custom={dir}>
              <motion.section
                key={step}
                ref={takeFocus}
                custom={dir}
                initial={{ opacity: 0, x: dir * 40, filter: "blur(6px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, x: dir * -40, filter: "blur(6px)" }}
                transition={{ duration: 0.35, ease: EASE }}
                className="rounded-[32px] bg-white p-7 shadow-[0_1px_0_rgba(23,25,35,0.04),0_30px_60px_-36px_rgba(23,25,35,0.35)] ring-1 ring-charcoal/[0.06] sm:p-10"
              >
                {card ? (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-electric-ink">
                        {String(step + 1).padStart(2, "0")} / {String(SETUP_CARDS.length).padStart(2, "0")}
                      </span>
                      {card.agent ? (
                        <span className="inline-flex items-center gap-2 rounded-full bg-shell px-2.5 py-1 text-xs font-medium text-slate">
                          <AgentIcon role={card.agent} className="size-5 rounded-md" />
                          {REVIEWERS[card.agent].name} uses this
                        </span>
                      ) : null}
                    </div>
                    <CardInput card={card} value={values[card.name]} onChange={set} error={fieldError} describedBy={describedBy} />
                    {card.hint ? (
                      <p id={`${card.name}-hint`} className="mt-3 text-sm text-quiet">
                        {card.hint}
                      </p>
                    ) : null}
                    {fieldError ? (
                      <p id={`${card.name}-error`} className="mt-3 text-sm font-medium text-error">
                        {fieldError}
                      </p>
                    ) : null}
                    <div className="mt-10 flex items-center justify-between gap-3">
                      {step > 0 ? (
                        <button type="button" onClick={() => go(step - 1)} className={navBtn}>
                          <Icon name="back" className="size-4" /> Back
                        </button>
                      ) : (
                        <span />
                      )}
                      <div className="flex items-center gap-2">
                        {card.optional && values[card.name].trim() === "" ? (
                          <button type="button" onClick={() => go(step + 1)} className={navBtn}>
                            Skip
                          </button>
                        ) : null}
                        <button type="submit" className={nextBtn}>
                          Next <Icon name="arrow" className="size-4 transition-transform group-hover:translate-x-0.5" />
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <Summary values={values} errors={errors} onEdit={go} pending={pending} onBack={() => go(step - 1)} />
                )}
              </motion.section>
            </AnimatePresence>
          </div>
          <p className="mt-4 text-center text-xs text-quiet">Saved until the server restarts. Nothing confidential, please.</p>
        </form>

        <div className="order-first lg:order-none">
          <div className="lg:sticky lg:top-24">
            <SetupVisual active={card?.agent ?? null} />
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

const navBtn =
  "inline-flex items-center gap-2 rounded-full px-5 py-3 text-[13px] font-bold uppercase tracking-[0.08em] text-slate transition-colors hover:bg-shell hover:text-charcoal";
const nextBtn =
  "group inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3.5 text-[13px] font-bold uppercase tracking-[0.08em] text-white transition-colors duration-300 hover:bg-electric hover:text-charcoal disabled:opacity-60";

function Progress({ step, onJump, errors }: { step: number; onJump: (i: number) => void; errors: FormState["fieldErrors"] }) {
  return (
    <nav aria-label="Questions" className="mt-4">
      <ol className="flex gap-1.5">
        {[...SETUP_CARDS, null].map((card, i) => {
          const label = card ? card.label : "Check your answers";
          const bad = card ? Boolean(errors[card.name]) : false;
          return (
            <li key={i} className="flex-1">
              <button
                type="button"
                onClick={() => onJump(i)}
                aria-label={`Go to: ${label}`}
                aria-current={i === step ? "step" : undefined}
                className="block w-full py-2"
              >
                <span
                  className={`block h-1.5 rounded-full transition-colors duration-300 ${
                    bad ? "bg-cut" : i < step ? "bg-electric" : i === step ? "bg-charcoal" : "bg-charcoal/10"
                  }`}
                />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function CardInput({
  card,
  value,
  onChange,
  error,
  describedBy,
}: {
  card: SetupCard;
  value: string;
  onChange: (value: string) => void;
  error: string | null;
  describedBy: string | undefined;
}) {
  const question = "mt-6 block text-3xl font-semibold leading-tight tracking-[-0.03em] text-charcoal sm:text-4xl";
  const common = { id: card.name, value, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy } as const;

  if (card.kind === "stage") {
    return (
      <fieldset aria-describedby={describedBy} data-invalid={error ? "true" : undefined}>
        <legend className={question}>{card.label}</legend>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {STAGES.map((stage) => (
            <label
              key={stage}
              className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-charcoal/10 bg-white p-4 transition-colors hover:border-charcoal/30 has-[:checked]:border-electric has-[:checked]:bg-electric-soft"
            >
              <input
                type="radio"
                name="stage-choice"
                value={stage}
                checked={value === stage}
                onChange={() => onChange(stage)}
                className="size-4 accent-electric"
              />
              <span>
                <span className="block font-semibold text-charcoal">{STAGE_LABELS[stage]}</span>
                <span className="block text-sm text-quiet">{STAGE_HINTS[stage]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <div>
      <label htmlFor={card.name} className={question}>
        {card.label}
        {card.optional ? <span className="ml-2 align-middle text-sm font-normal tracking-normal text-quiet">Optional</span> : null}
      </label>
      <div className="mt-8">
        {card.kind === "long" ? (
          <textarea
            {...common}
            rows={2}
            placeholder={card.placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={`${inputBase} min-h-24 resize-none text-xl [field-sizing:content] sm:text-2xl`}
          />
        ) : (
          <input
            {...common}
            type={card.kind === "date" ? "date" : "text"}
            inputMode={card.kind === "number" ? "numeric" : undefined}
            placeholder={card.placeholder ?? (card.kind === "number" ? "0" : undefined)}
            autoComplete={card.name === "company_name" ? "organization" : "off"}
            onChange={(e) => onChange(e.target.value)}
            className={inputBase}
          />
        )}
      </div>
      {card.picks ? (
        <div className="mt-5 flex flex-wrap gap-2">
          {card.picks.map((pick) => (
            <motion.button
              key={pick}
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => onChange(pick)}
              aria-pressed={value === pick}
              className={`min-w-12 rounded-full border-2 px-4 py-2 font-mono text-sm font-semibold transition-colors ${
                value === pick ? "border-charcoal bg-charcoal text-white" : "border-charcoal/10 text-charcoal hover:border-charcoal/40"
              }`}
            >
              {pick}
            </motion.button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Summary({
  values,
  errors,
  onEdit,
  onBack,
  pending,
}: {
  values: FormValues;
  errors: FormState["fieldErrors"];
  onEdit: (i: number) => void;
  onBack: () => void;
  pending: boolean;
}) {
  const shown = (card: SetupCard) => {
    const v = values[card.name].trim();
    if (!v) return "Skipped";
    if (card.kind === "stage") return STAGE_LABELS[v as keyof typeof STAGE_LABELS] ?? v;
    return v.split(/\r?\n/).filter(Boolean).join(" · ");
  };
  return (
    <div>
      <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-electric-ink">All set</span>
      <h2 className="mt-6 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Check your answers.</h2>
      <dl className="mt-6 divide-y divide-charcoal/[0.06]">
        {SETUP_CARDS.map((card, i) => (
          <div key={card.name} className="flex items-start gap-4 py-3">
            <div className="min-w-0 flex-1">
              <dt className="text-xs text-quiet">{card.label}</dt>
              <dd className={`mt-0.5 font-medium ${values[card.name].trim() ? "text-charcoal" : "text-quiet"}`}>{shown(card)}</dd>
              {errors[card.name] ? <dd className="mt-0.5 text-sm font-medium text-error">{errors[card.name]}</dd> : null}
            </div>
            <button type="button" onClick={() => onEdit(i)} className="shrink-0 text-sm font-semibold text-electric-ink underline-offset-4 hover:underline">
              Edit<span className="sr-only">: {card.label}</span>
            </button>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className={navBtn}>
          <Icon name="back" className="size-4" /> Back
        </button>
        <button type="submit" disabled={pending} className={nextBtn}>
          {pending ? "Creating your draft…" : "Create draft"}
          <Icon name="arrow" className="size-4" />
        </button>
      </div>
      <p className="mt-4 text-right text-xs text-quiet">Nothing is final. You confirm on the next screen.</p>
    </div>
  );
}
