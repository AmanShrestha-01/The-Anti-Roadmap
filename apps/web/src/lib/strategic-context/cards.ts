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
    hint: "One sentence is enough.",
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
    label: "What is the one thing you need to get done next?",
    hint: "Something you can count, like “20 paying users”.",
    kind: "text",
    placeholder: "20 paying users",
    agent: "strategist",
  },
  { name: "goal_deadline", label: "By when?", kind: "date", optional: true, agent: "strategist" },
  {
    name: "weekly_capacity_hours",
    label: "How many hours a week do you really have for it?",
    hint: "Be honest. Whole hours.",
    kind: "number",
    picks: ["5", "10", "15", "20", "30", "40"],
    agent: "analyst",
  },
  {
    name: "secondary_goals",
    label: "Anything else you want to get done?",
    hint: "One per line, up to three.",
    kind: "long",
    optional: true,
    agent: "skeptic",
  },
  {
    name: "constraints",
    label: "Is there anything you have decided not to do?",
    hint: "One per line, up to five. Like “No paid ads”.",
    kind: "long",
    optional: true,
    agent: "skeptic",
  },
];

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
