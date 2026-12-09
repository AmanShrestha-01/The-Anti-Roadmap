"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useActionState, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { createDraftAction, type FormState } from "@/app/intake/actions";
import { AgentIcon } from "@/components/agents/agents";
import { EASE, Icon } from "@/components/demo/ui";
import { REVIEWERS } from "@/lib/review/present";
import {
  firstStepWithError,
  SETUP_STEPS,
  stepProblem,
  stepRecap,
  SUMMARY_STEP,
  type Lead,
  type SetupCard,
  type SetupStep,
} from "@/lib/strategic-context/cards";
import {
  EMPTY_FORM_VALUES,
  FIELD_NAMES,
  STAGES,
  STAGE_HINTS,
  STAGE_LABELS,
  type FieldName,
  type FormValues,
} from "@/lib/strategic-context/types";

import { FormAlert } from "./form-alert";
import { SetupVisual } from "./setup-visual";
import { capitalizeField } from "@/lib/text";

/**
 * Company setup in four short steps, each built on the answers before it, then a summary
 * to check before the draft is created (ADR-030, ADR-032). The answers travel in hidden fields of one form, so the server action and
 * the API's validation are unchanged; nothing here decides what is valid beyond "a
 * required answer is not blank".
 */

const initialState: FormState = { message: null, fieldErrors: {}, values: null, outcomeUnknown: false };

const fieldBase =
  "block w-full rounded-2xl border border-charcoal/[0.09] bg-surface/70 px-5 font-medium tracking-[-0.015em] text-charcoal shadow-[inset_0_1px_2px_rgba(23,25,35,0.04)] transition-[border-color,box-shadow,background-color] duration-200 placeholder:font-normal placeholder:text-quiet/50 hover:border-charcoal/25 focus:border-electric focus:bg-surface focus:shadow-[0_0_0_5px_rgba(255,255,255,0.14)] focus:outline-none focus-visible:outline-none aria-[invalid=true]:border-cut";
const fieldBig = `${fieldBase} py-4 text-2xl sm:text-[1.7rem]`;
const fieldSmall = `${fieldBase} py-3.5 text-lg`;

/** The control that should take focus for a field: the checked stage, or the field itself. */
function fieldNode(root: ParentNode, name: FieldName): HTMLElement | null {
  return (
    root.querySelector<HTMLElement>(`[data-field="${name}"]:checked`) ?? root.querySelector<HTMLElement>(`[data-field="${name}"]`)
  );
}

export function IntakeCards() {
  const [state, formAction, pending] = useActionState(createDraftAction, initialState);
  const [values, setValues] = useState<FormValues>(EMPTY_FORM_VALUES);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [local, setLocal] = useState<{ name: FieldName; message: string } | null>(null);
  const [seen, setSeen] = useState(state);
  const focusedStep = useRef(0);
  // The field to focus when the step mounts after a server error; otherwise its first.
  const [focusName, setFocusName] = useState<FieldName | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // A new result from the server: keep what was typed and go to the first problem.
  if (state !== seen) {
    setSeen(state);
    if (state.values) setValues(state.values);
    const first = firstStepWithError(state.fieldErrors);
    if (first !== null) {
      setFocusName(first.name);
      setDir(-1);
      setStep(first.step);
    }
  }

  const current: SetupStep | undefined = SETUP_STEPS[step];
  const errors = state.fieldErrors;

  // AnimatePresence mounts the new step only after the old one has left, so the effect
  // only marks focus as due; the step takes it when it mounts (see `takeFocus`).
  const focusDue = useRef(false);
  useEffect(() => {
    if (focusedStep.current === step) return;
    focusedStep.current = step;
    focusDue.current = true;
  }, [step]);

  const takeFocus = (node: HTMLElement | null) => {
    if (!node || !focusDue.current) return;
    focusDue.current = false;
    const name = focusName ?? SETUP_STEPS[step]?.cards[0]?.name;
    if (name) fieldNode(node, name)?.focus({ preventScroll: true });
  };

  const go = (next: number) => {
    setLocal(null);
    setFocusName(null);
    setDir(next > step ? 1 : -1);
    setStep(Math.max(0, Math.min(SUMMARY_STEP, next)));
  };

  const set = (name: FieldName, value: string) => {
    if (local?.name === name) setLocal(null);
    setValues((v) => ({ ...v, [name]: value }));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (step === SUMMARY_STEP) return; // the real submission
    event.preventDefault();
    if (!current) return;
    const problem = stepProblem(current, values);
    if (problem) {
      setLocal(problem);
      if (formRef.current) fieldNode(formRef.current, problem.name)?.focus();
      return;
    }
    go(step + 1);
  };

  // Enter moves to the next question in the step, and from the last one to the next step.
  // Shift+Enter still adds a line in a long answer. Buttons keep their own Enter behaviour.
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
    event.preventDefault();
    const names = current?.cards.map((c) => c.name) ?? [];
    const at = names.indexOf(target.dataset.field as FieldName);
    const next = at >= 0 ? names[at + 1] : undefined;
    const node = next ? fieldNode(event.currentTarget, next) : null;
    if (node) node.focus();
    else event.currentTarget.requestSubmit();
  };

  const errorFor = (name: FieldName) => (local?.name === name ? local.message : (errors[name] ?? null));

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
        <form
          ref={formRef}
          action={formAction}
          onSubmit={onSubmit}
          onKeyDown={onKeyDown}
          noValidate
          className="min-w-0"
          aria-describedby="intake-status"
        >
          {FIELD_NAMES.map((name) => (
            <textarea key={name} name={name} value={values[name]} readOnly hidden aria-hidden tabIndex={-1} />
          ))}

          <h1 className="text-4xl font-bold leading-[1.05] tracking-[-0.022em] text-charcoal sm:text-5xl">
            Four steps.
            <span className="block text-quiet/60">Each one builds on the last.</span>
          </h1>
          <Progress step={step} onJump={go} errors={errors} />
          <MobileThread step={step} values={values} />

          <div id="intake-status" className="mt-6 empty:hidden">
            <FormAlert message={state.message} />
          </div>

          <div className="relative mt-6 min-h-[420px]">
            <AnimatePresence mode="wait" initial={false} custom={dir}>
              <motion.section
                key={step}
                ref={takeFocus}
                custom={dir}
                initial={{ opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.985 }}
                transition={{ duration: 0.4, ease: EASE }}
                className="rounded-[32px] bg-surface/80 p-6 shadow-[0_1px_0_rgba(23,25,35,0.04),0_40px_80px_-48px_rgba(23,25,35,0.45)] ring-1 ring-charcoal/[0.06] backdrop-blur-xl sm:p-10"
              >
                {current ? (
                  <StepBody step={current} index={step} values={values} onChange={set} errorFor={errorFor} onBack={() => go(step - 1)} />
                ) : (
                  <Summary values={values} errors={errors} onEdit={go} pending={pending} onBack={() => go(step - 1)} />
                )}
              </motion.section>
            </AnimatePresence>
          </div>
          <p className="mt-4 text-center text-xs text-quiet">No accounts yet: your link is the only key. Nothing confidential, please.</p>
        </form>

        <div className="order-first hidden lg:order-none lg:block">
          <div className="lg:sticky lg:top-24">
            <SetupVisual step={step} values={values} onJump={go} />
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

const navBtn =
  "inline-flex items-center gap-2 rounded-full px-5 py-3 text-[13px] caps text-slate transition-colors hover:bg-shell hover:text-charcoal";
const nextBtn =
  "group inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-[13px] caps text-black shadow-[0_14px_30px_-16px_rgba(23,25,35,0.8)] transition-[background-color,color,transform] duration-300 hover:bg-neutral-200 hover:text-black active:scale-[0.98] disabled:opacity-60";

function StepBody({
  step,
  index,
  values,
  onChange,
  errorFor,
  onBack,
}: {
  step: SetupStep;
  index: number;
  values: FormValues;
  onChange: (name: FieldName, value: string) => void;
  errorFor: (name: FieldName) => string | null;
  onBack: () => void;
}) {
  const single = step.cards.length === 1;
  const hasLong = step.cards.some((c) => c.kind === "long");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="kicker text-electric-ink">
          {index + 1} of {SETUP_STEPS.length}
          {single ? (
            <>
              {" "}
              <span className="text-charcoal/25">·</span> {step.title}
            </>
          ) : null}
        </p>
        <span className="inline-flex items-center gap-2 rounded-full bg-shell/80 py-1 pl-1 pr-3 text-xs font-medium text-slate">
          <AgentIcon role={step.agent} className="size-6 rounded-full" />
          Read by {REVIEWERS[step.agent].name} ({REVIEWERS[step.agent].role})
        </span>
      </div>
      {single ? null : (
        <h2 className="mt-5 text-4xl font-bold tracking-[-0.022em] text-charcoal sm:text-5xl">{step.title}</h2>
      )}
      <p className={`${single ? "mt-5" : "mt-3"} max-w-2xl text-lg leading-relaxed text-slate sm:text-xl`}>
        <LeadText lead={step.lead(values)} />
      </p>
      <div className={single ? "" : "mt-8 space-y-8"}>
        {step.cards.map((card) => (
          <CardInput
            key={card.name}
            card={card}
            big={single}
            value={values[card.name]}
            onChange={(v) => onChange(card.name, v)}
            error={errorFor(card.name)}
          />
        ))}
      </div>

      <p className="mt-8 flex items-start gap-2.5 border-t border-charcoal/[0.06] pt-5 text-sm text-slate">
        <Icon name="spark" className="mt-0.5 size-4 shrink-0 text-electric-ink" />
        <span>
          <span className="font-semibold text-charcoal">Why we ask: </span>
          {step.why}
        </span>
      </p>

      <div className="mt-6 flex items-center justify-between gap-3">
        {index > 0 ? (
          <button type="button" onClick={onBack} className={navBtn}>
            <Icon name="back" className="size-4" /> Back
          </button>
        ) : (
          <KeyHint long={hasLong} />
        )}
        <button type="submit" className={`${nextBtn} ml-auto`}>
          {index === SETUP_STEPS.length - 1 ? "Review" : "Next"}
          <Icon name="arrow" className="size-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </>
  );
}

/** How to move on by keyboard; Shift+Enter matters only where a new line is allowed. */
/**
 * On small screens the thread panel is hidden, so the answers so far ride above the card
 * as one line of linked chips: each finished step, then the one being answered.
 */
function MobileThread({ step, values }: { step: number; values: FormValues }) {
  const done = SETUP_STEPS.slice(0, step)
    .map((s, i) => ({ title: s.title, recap: stepRecap(i, values) }))
    .filter((d): d is { title: string; recap: string } => Boolean(d.recap));
  if (done.length === 0) return null;
  return (
    <p className="mt-4 flex flex-wrap items-center gap-1.5 text-xs lg:hidden" aria-label="Your answers so far">
      {done.map((d, i) => (
        <span key={d.title} className="inline-flex items-center gap-1.5">
          {i > 0 ? <span aria-hidden className="h-px w-3 bg-electric" /> : null}
          <span className="max-w-[14rem] truncate rounded-full bg-raised px-2.5 py-1 font-semibold text-white">{d.recap}</span>
        </span>
      ))}
    </p>
  );
}

/** A lead line with its stressed words in the ink colour. Plain text only: no HTML is rendered. */
export function LeadText({ lead }: { lead: Lead }) {
  return (
    <>
      {lead.map((part, i) =>
        typeof part === "string" ? (
          <span key={i}>{part}</span>
        ) : (
          <strong key={i} className="font-semibold text-charcoal">
            {part.em}
          </strong>
        ),
      )}
    </>
  );
}

function KeyHint({ long }: { long: boolean }) {
  return (
    <p className="hidden items-center gap-2 text-xs text-quiet sm:flex" aria-hidden>
      <kbd className={kbd}>
        Enter <Icon name="enter" className="size-3" />
      </kbd>
      next
      {long ? (
        <>
          <span className="mx-1 text-charcoal/20">·</span>
          <kbd className={kbd}>Shift</kbd>+<kbd className={kbd}>Enter</kbd>
          new line
        </>
      ) : null}
    </p>
  );
}

const kbd =
  "inline-flex items-center gap-1 rounded-md border border-charcoal/15 bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-charcoal shadow-[0_1px_0_rgba(23,25,35,0.12)]";

function Progress({ step, onJump, errors }: { step: number; onJump: (i: number) => void; errors: FormState["fieldErrors"] }) {
  return (
    <nav aria-label="Steps" className="mt-8">
      <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${SETUP_STEPS.length + 1}, minmax(0, 1fr))` }}>
        {[...SETUP_STEPS, null].map((s, i) => {
          const label = s ? s.title : "Review";
          const bad = s ? s.cards.some((c) => Boolean(errors[c.name])) : false;
          return (
            <li key={label}>
              <button
                type="button"
                onClick={() => onJump(i)}
                aria-label={`Go to: ${label}`}
                aria-current={i === step ? "step" : undefined}
                className="group block w-full pb-1 pt-2 text-left"
              >
                <span
                  className={`block h-1 rounded-full transition-colors duration-500 ${
                    bad ? "bg-cut" : i < step ? "bg-electric" : i === step ? "bg-raised" : "bg-raised/10 group-hover:bg-raised/25"
                  }`}
                />
                <span
                  className={`mt-2 hidden truncate text-xs transition-colors sm:block ${
                    i === step ? "font-semibold text-charcoal" : "text-quiet group-hover:text-charcoal"
                  }`}
                >
                  {s ? s.title.replace(/^Your (.)/, (_, c: string) => c.toUpperCase()) : "Review"}
                </span>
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
  big,
  value,
  onChange,
  error,
}: {
  card: SetupCard;
  big: boolean;
  value: string;
  onChange: (value: string) => void;
  error: string | null;
}) {
  const question = big
    ? "mt-6 block font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.02em] text-charcoal sm:text-[2.6rem]"
    : "block text-lg font-semibold tracking-[-0.02em] text-charcoal";
  const hintId = card.hint ? `${card.name}-hint` : undefined;
  const errorId = error ? `${card.name}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const common = {
    id: card.name,
    "data-field": card.name,
    value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
  } as const;
  const optional = card.optional ? (
    <span className="ml-2 align-middle text-xs font-medium tracking-normal text-quiet">Optional</span>
  ) : null;
  const hint = card.hint ? (
    <p id={hintId} className={big ? "mt-3 text-base text-quiet" : "mt-1 text-sm text-quiet"}>
      {card.hint}
    </p>
  ) : null;
  const err = error ? (
    <p id={errorId} className="mt-2 text-sm font-medium text-error">
      {error}
    </p>
  ) : null;
  const gap = big ? "mt-7" : "mt-3";

  if (card.kind === "stage") {
    return (
      <fieldset aria-describedby={describedBy} data-invalid={error ? "true" : undefined}>
        <legend className={question}>{card.label}</legend>
        <div className={`${gap} grid grid-cols-2 gap-2.5 sm:grid-cols-4`}>
          {STAGES.map((stage) => (
            <label
              key={stage}
              className="relative flex cursor-pointer flex-col gap-0.5 rounded-2xl border border-charcoal/[0.09] bg-surface/70 p-4 transition-[border-color,box-shadow,background-color] hover:border-charcoal/30 has-[:checked]:border-electric has-[:checked]:bg-electric-soft/70 has-[:checked]:shadow-[0_0_0_4px_rgba(255,255,255,0.12)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-charcoal"
            >
              <input
                type="radio"
                name="stage-choice"
                data-field="stage"
                value={stage}
                checked={value === stage}
                onChange={() => onChange(stage)}
                // Invisible but covering the tile, so the tile itself is the radio to click.
                className="absolute inset-0 cursor-pointer appearance-none rounded-2xl opacity-0"
              />
              <span className="font-semibold text-charcoal">{STAGE_LABELS[stage]}</span>
              <span className="text-xs leading-snug text-quiet">{STAGE_HINTS[stage]}</span>
            </label>
          ))}
        </div>
        {err}
      </fieldset>
    );
  }

  return (
    <div>
      <label htmlFor={card.name} className={question}>
        {card.label}
        {optional}
      </label>
      {hint}
      <div className={gap}>
        {card.kind === "long" ? (
          <textarea
            {...common}
            rows={2}
            placeholder={card.placeholder}
            onChange={(e) => onChange(capitalizeField(e.target))}
            className={`${big ? fieldBig : fieldSmall} min-h-24 resize-none leading-snug [field-sizing:content] ${big ? "!text-xl sm:!text-2xl" : ""}`}
          />
        ) : (
          <input
            {...common}
            type={card.kind === "date" ? "date" : "text"}
            inputMode={card.kind === "number" ? "numeric" : undefined}
            placeholder={card.placeholder ?? (card.kind === "number" ? "0" : undefined)}
            autoComplete={card.name === "company_name" ? "organization" : "off"}
            onChange={(e) => onChange(card.kind === "text" ? capitalizeField(e.target) : e.target.value)}
            className={big ? fieldBig : fieldSmall}
          />
        )}
      </div>
      {card.picks ? (
        <div className="mt-3 flex gap-1.5 sm:flex-wrap sm:gap-2">
          {card.picks.map((pick) => (
            <motion.button
              key={pick}
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => onChange(pick)}
              aria-pressed={value === pick}
              // On phones the picks share one row; on wider screens they keep their own width.
              className={`min-w-10 flex-1 rounded-full py-2 text-sm font-semibold tabular-nums ring-1 transition-colors sm:min-w-12 sm:flex-none sm:px-4 ${
                value === pick ? "bg-raised text-white ring-charcoal" : "bg-surface/70 text-charcoal ring-charcoal/10 hover:ring-charcoal/40"
              }`}
            >
              {pick}
            </motion.button>
          ))}
        </div>
      ) : null}
      {err}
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
    if (!v) return "Not set";
    if (card.kind === "stage") return STAGE_LABELS[v as keyof typeof STAGE_LABELS] ?? v;
    if (card.name === "team_size") return `${v} ${v === "1" ? "person" : "people"}`;
    if (card.name === "weekly_capacity_hours") return `${v} h`;
    return v.split(/\r?\n/).filter(Boolean).join(" · ");
  };
  return (
    <div>
      <p className="kicker inline-flex items-center gap-2 text-electric-ink">
        <Icon name="check" className="size-4" /> All four done
      </p>
      <h2 className="mt-4 text-4xl font-bold tracking-[-0.02em] sm:text-5xl">Check your answers.</h2>
      <p className="mt-2 text-lg text-slate">
        This is everything your agents will plan from. Nothing is final until you confirm, and you can add a deadline for the goal
        or what you have ruled out on the next page.
      </p>
      <div className="mt-8 divide-y divide-charcoal/[0.06] overflow-hidden rounded-3xl bg-shell/50 ring-1 ring-charcoal/[0.05]">
        {SETUP_STEPS.map((s, i) => {
          const bad = s.cards.some((c) => Boolean(errors[c.name]));
          return (
            <section key={s.title} aria-label={s.title} className={`relative p-5 sm:p-6 ${bad ? "bg-cut-soft/40" : ""}`}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-bold tracking-[-0.02em] text-charcoal">{s.title}</h3>
                <button
                  type="button"
                  onClick={() => onEdit(i)}
                  className="rounded-full px-3 py-1 text-sm font-semibold text-electric-ink transition-colors hover:bg-surface"
                >
                  Edit<span className="sr-only">: {s.title}</span>
                </button>
              </div>
              <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
                {s.cards.map((card) => (
                  <div key={card.name} className="contents">
                    <dt className="text-sm text-quiet">{card.short}</dt>
                    <dd className={`break-words font-medium leading-snug ${values[card.name].trim() ? "text-charcoal" : "text-quiet"}`}>
                      {shown(card)}
                      {errors[card.name] ? <span className="mt-1 block text-sm text-error">{errors[card.name]}</span> : null}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
      <div className="mt-8 flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className={navBtn}>
          <Icon name="back" className="size-4" /> Back
        </button>
        <button type="submit" disabled={pending} className={nextBtn}>
          {pending ? "Creating your draft…" : "Create draft"}
          <Icon name="arrow" className="size-4" />
        </button>
      </div>
    </div>
  );
}
