/**
 * The setup questions and the six steps that group them. Display and navigation only:
 * the API still checks every answer when the draft is created. Type-only imports, so
 * `node --test` can run this file.
 *
 * Six week-first steps (ADR-031): the company in a line, the one result it needs, the hours
 * the founder really has, what is already booked, this week's deadlines, and what keeps
 * getting put off. Every answer feeds the Monday Sort's agents directly.
 */

import type { ReviewerRole } from "../review/present";
import type { FieldErrors, FieldName, FormValues } from "./types";

export type CardKind = "text" | "long" | "number" | "stage" | "date";

export type SetupCard = {
  name: FieldName;
  /** A two-word name for summaries. */
  short: string;
  /** The question; the same wording as the draft editor's label. */
  label: string;
  hint?: string;
  kind: CardKind;
  optional?: boolean;
  /** Tap-to-fill answers. */
  picks?: readonly string[];
  placeholder?: string;
  /** The AI agent that relies on this answer most. */
  agent?: ReviewerRole;
};

export const SETUP_CARDS: readonly SetupCard[] = [
  { name: "company_name", short: "Company", label: "What is your company called?", kind: "text", placeholder: "Your company" },
  {
    name: "product_description",
    short: "Building",
    label: "What do you make, and who is it for?",
    hint: "One sentence: who it helps and what it does for them.",
    kind: "long",
    placeholder: "An app that helps dog walkers find new clients.",
    agent: "strategist",
  },
  { name: "stage", short: "Stage", label: "How far along are you?", kind: "stage", agent: "strategist" },
  {
    name: "team_size",
    short: "Team",
    label: "How many people work on it, you included?",
    kind: "number",
    picks: ["1", "2", "3", "5", "10"],
    agent: "analyst",
  },
  {
    name: "primary_goal",
    short: "Goal",
    label: "What is the one result the company needs next?",
    hint: "A number you can check, like 20 paying walkers or €2k a month.",
    kind: "text",
    placeholder: "20 paying walkers",
    agent: "strategist",
  },
  {
    name: "goal_baseline",
    short: "Today",
    label: "Where are you today on that?",
    hint: "Same measure, honest number. 0 is fine.",
    kind: "text",
    placeholder: "6 paying walkers",
    agent: "analyst",
  },
  {
    name: "goal_deadline",
    short: "By",
    label: "By when do you need it?",
    hint: "A real date makes the trade-offs sharper.",
    kind: "date",
    optional: true,
    agent: "strategist",
  },
  {
    name: "weekly_capacity_hours",
    short: "Hours a week",
    label: "How many focused hours do you really have this week?",
    hint: "After meetings, your job, classes and life. Hours you can actually build, sell or ship.",
    kind: "number",
    picks: ["5", "10", "15", "20", "30", "40"],
    agent: "analyst",
  },
  {
    name: "booked",
    short: "Already booked",
    label: "What is already booked this week?",
    hint: "One per line: meetings, calls, your job, promises to people. Leave it empty if the week is clear.",
    kind: "long",
    optional: true,
    placeholder: "Investor call on Tuesday\nPart-time job Thursday and Friday",
    agent: "analyst",
  },
  {
    name: "week_deadlines",
    short: "Deadlines",
    label: "What has a hard deadline this week?",
    hint: "One per line, up to five. Only real dates: someone is waiting, or something stops.",
    kind: "long",
    optional: true,
    placeholder: "Demo for the pilot customer on Friday",
    agent: "analyst",
  },
  {
    name: "putting_off",
    short: "Putting off",
    label: "What do you keep putting off, and why?",
    hint: "The task you avoid is often the one that matters. Be honest about why.",
    kind: "long",
    placeholder: "Calling walkers who signed up and left. It feels awkward.",
    agent: "skeptic",
  },
  {
    name: "constraints",
    short: "Not doing",
    label: "What have you decided not to do yet?",
    hint: "One per line, up to five. Like No paid ads, or No new features until 10 users. Your agents hold you to it.",
    kind: "long",
    optional: true,
    agent: "skeptic",
  },
  {
    name: "secondary_goals",
    short: "Other goals",
    label: "Anything else you want to get done?",
    hint: "One per line, up to three. Leave it empty if the one result is enough.",
    kind: "long",
    optional: true,
    agent: "skeptic",
  },
];

/** Each question's card, by field name, so the draft editor asks in the same words. */
export const CARD_BY_NAME = Object.fromEntries(SETUP_CARDS.map((card) => [card.name, card])) as Record<
  FieldName,
  SetupCard
>;

export type SetupStep = {
  title: string;
  /** Why this matters, in one line, and where that comes from. */
  why: string;
  source?: string;
  agent: ReviewerRole;
  cards: readonly SetupCard[];
};

const cards = (...names: FieldName[]) => names.map((name) => CARD_BY_NAME[name]);

/** The six setup steps. Other goals are asked only in the draft editor: one goal first. */
export const SETUP_STEPS: readonly SetupStep[] = [
  {
    title: "Your company",
    why: "Every call your agents make starts from your stage and your team.",
    agent: "strategist",
    cards: cards("company_name", "product_description", "stage", "team_size"),
  },
  {
    title: "Your goal",
    why: "Each task is judged by one thing: does it close the gap to this number?",
    agent: "strategist",
    cards: cards("primary_goal", "goal_baseline", "goal_deadline"),
  },
  {
    title: "Your hours",
    why: "Everything this week has to fit here. Code does the sums, never the AI.",
    agent: "analyst",
    cards: cards("weekly_capacity_hours"),
  },
  {
    title: "Your bookings",
    why: "Booked time breaks the week into pieces. Your agents plan around it.",
    agent: "analyst",
    cards: cards("booked"),
  },
  {
    title: "Your deadlines",
    why: "A real deadline goes first. Everything else has to earn its place.",
    agent: "analyst",
    cards: cards("week_deadlines"),
  },
  {
    title: "Putting off",
    why: "The work you avoid is often the bottleneck. Gryffindor will ask about it.",
    agent: "skeptic",
    cards: cards("putting_off", "constraints"),
  },
];

/** The index of the last screen: the summary, after every step. */
export const SUMMARY_STEP = SETUP_STEPS.length;

/** Required answers can't be blank; everything else is the API's to judge. */
export function cardProblem(card: SetupCard, value: string): string | null {
  if (card.optional || value.trim() !== "") return null;
  return card.kind === "stage" ? "Pick one to go on." : "Answer this to go on.";
}

/** The first blank required answer in a step, if any. */
export function stepProblem(step: SetupStep, values: FormValues): { name: FieldName; message: string } | null {
  for (const card of step.cards) {
    const message = cardProblem(card, values[card.name]);
    if (message) return { name: card.name, message };
  }
  return null;
}

/** The first step with an API error, and its first field with one. */
export function firstStepWithError(errors: FieldErrors): { step: number; name: FieldName } | null {
  for (const [step, s] of SETUP_STEPS.entries()) {
    const card = s.cards.find((c) => Boolean(errors[c.name]));
    if (card) return { step, name: card.name };
  }
  return null;
}
