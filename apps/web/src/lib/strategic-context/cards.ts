/**
 * The setup questions, one card each, in order. Display and navigation only: the API
 * still checks every answer when the draft is created. Type-only imports, so
 * `node --test` can run this file.
 */

import type { ReviewerRole } from "../review/present";
import type { FieldErrors, FieldName } from "./types";

export type CardKind = "text" | "long" | "number" | "stage" | "date";

export type SetupCard = {
  name: FieldName;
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
  { name: "company_name", label: "What is your company called?", kind: "text", placeholder: "Your company" },
  {
    name: "product_description",
    label: "What do you make, and who is it for?",
    hint: "One sentence: who it helps and what it does for them.",
    kind: "long",
    placeholder: "An app that helps dog walkers find new clients.",
    agent: "strategist",
  },
  { name: "stage", label: "How far along are you?", kind: "stage", agent: "strategist" },
  {
    name: "team_size",
    label: "How many people work on it, you included?",
    kind: "number",
    picks: ["1", "2", "3", "5", "10"],
    agent: "analyst",
  },
  {
    name: "primary_goal",
    label: "What is the one result you need next?",
    hint: "Make it a number you can check, like “20 paying walkers” or “€2k a month”.",
    kind: "text",
    placeholder: "20 paying walkers",
    agent: "strategist",
  },
  {
    name: "goal_baseline",
    label: "Where are you today on that?",
    hint: "Same measure, honest number. “6 paying walkers”, or “0 so far”.",
    kind: "text",
    placeholder: "6 paying walkers",
    agent: "analyst",
  },
  {
    name: "goal_deadline",
    label: "By when do you need it?",
    hint: "A real date makes the trade-offs sharper.",
    kind: "date",
    optional: true,
    agent: "strategist",
  },
  {
    name: "goal_why",
    label: "Why does it matter now?",
    hint: "What happens if you miss it? The real reason, like “we raise in March”.",
    kind: "long",
    placeholder: "We need proof walkers will pay before we raise in March.",
    agent: "strategist",
  },
  {
    name: "main_blocker",
    label: "What is the biggest thing in the way?",
    hint: "Name one, and be specific.",
    kind: "long",
    placeholder: "Walkers sign up but never finish their profile.",
    agent: "skeptic",
  },
  {
    name: "weekly_capacity_hours",
    label: "How many hours a week do you really have for it?",
    hint: "After your job, classes and life. Focused hours, not hoped-for ones.",
    kind: "number",
    picks: ["5", "10", "15", "20", "30", "40"],
    agent: "analyst",
  },
  {
    name: "secondary_goals",
    label: "Anything else you want to get done?",
    hint: "One per line, up to three. Leave it empty if the one result is enough.",
    kind: "long",
    optional: true,
    agent: "skeptic",
  },
  {
    name: "constraints",
    label: "Is there anything you have decided not to do?",
    hint: "One per line, up to five. Like “No paid ads” or “No new features until 10 users”.",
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

/** The index of the last card: the summary, after every question. */
export const SUMMARY_STEP = SETUP_CARDS.length;

/** Required answers can't be blank; everything else is the API's to judge. */
export function cardProblem(card: SetupCard, value: string): string | null {
  if (card.optional || value.trim() !== "") return null;
  return card.kind === "stage" ? "Pick one to go on." : "Answer this to go on.";
}

/** The first card with an API error, so a failed submission lands where it can be fixed. */
export function firstCardWithError(errors: FieldErrors): number | null {
  const index = SETUP_CARDS.findIndex((card) => Boolean(errors[card.name]));
  return index === -1 ? null : index;
}
