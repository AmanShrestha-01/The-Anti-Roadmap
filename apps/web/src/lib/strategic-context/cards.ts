/**
 * The setup questions and the six steps that group them. Display and navigation only:
 * the API still checks every answer when the draft is created. Type-only imports, so
 * `node --test` can run this file.
 *
 * Six steps, each asking about one thing that research ties to startups living or dying
 * (ADR-030): the customer, real proof, one number, money and time, and the biggest risk.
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
    name: "customer_problem",
    short: "Customer",
    label: "Who has the problem, and how do they handle it today?",
    hint: "Name the person and what they do now without you: a spreadsheet, a workaround, or nothing.",
    kind: "long",
    placeholder: "Dog walkers find clients by word of mouth and Facebook groups.",
    agent: "strategist",
  },
  {
    name: "evidence",
    short: "Proof",
    label: "What have people actually done to show they want it?",
    hint: "Paid, signed up, came back, asked for more. Compliments don't count. Nothing yet is an honest answer.",
    kind: "long",
    placeholder: "4 walkers paid for a month. 2 asked for a team plan.",
    agent: "skeptic",
  },
  {
    name: "primary_goal",
    short: "Goal",
    label: "What is the one result you need next?",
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
    name: "runway",
    short: "Runway",
    label: "How long can you keep going as you are?",
    hint: "Money, savings or time, in your own words.",
    kind: "text",
    placeholder: "About 9 months of savings",
    agent: "analyst",
  },
  {
    name: "weekly_capacity_hours",
    short: "Hours a week",
    label: "How many hours a week do you really have for it?",
    hint: "After your job, classes and life. Focused hours, not hoped-for ones.",
    kind: "number",
    picks: ["5", "10", "15", "20", "30", "40"],
    agent: "analyst",
  },
  {
    name: "main_blocker",
    short: "Biggest risk",
    label: "What is most likely to stop you?",
    hint: "Name one thing, and be specific.",
    kind: "long",
    placeholder: "Walkers sign up but never finish their profile.",
    agent: "skeptic",
  },
  {
    name: "constraints",
    short: "Not doing",
    label: "What have you decided not to do yet?",
    hint: "One per line, up to five. Like No paid ads, or No new features until 10 users.",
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
    why: "Every call your AI agents make starts from your stage and your team.",
    agent: "strategist",
    cards: cards("company_name", "product_description", "stage", "team_size"),
  },
  {
    title: "Your customer",
    why: "No market need is one of the top two reasons startups fail.",
    source: "CB Insights",
    agent: "strategist",
    cards: cards("customer_problem"),
  },
  {
    title: "Your proof",
    why: "What people do tells you more than what they say.",
    source: "The Mom Test",
    agent: "skeptic",
    cards: cards("evidence"),
  },
  {
    title: "Your number",
    why: "Know the one number that tells you whether it is working.",
    source: "Paul Graham",
    agent: "strategist",
    cards: cards("primary_goal", "goal_baseline", "goal_deadline"),
  },
  {
    title: "Your fuel",
    why: "Running out of money is the most common way startups die.",
    source: "CB Insights",
    agent: "analyst",
    cards: cards("runway", "weekly_capacity_hours"),
  },
  {
    title: "Your risk",
    why: "Growing before it is time sinks more young startups than anything else.",
    source: "Startup Genome",
    agent: "skeptic",
    cards: cards("main_blocker", "constraints"),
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
