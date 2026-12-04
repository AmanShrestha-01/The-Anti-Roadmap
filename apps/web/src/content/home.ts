/**
 * Home-page copy and its one worked example.
 *
 * The Monday example is fixed, hand-written content: every hour figure and every status
 * line below is typed here, not computed, and the sort is an illustration of the Monday
 * Sort (labelled as an example on the page), not output from a model.
 */

import type { CubeTone } from "@/components/cube/week-cube";

export type MondayPile = "this-week" | "later" | "drop";

export type MondayTask = {
  id: string;
  label: string;
  hours: number;
  tone: CubeTone;
  pile: MondayPile;
  why: string;
};

export const mondayExample = {
  capacityHours: 15,
  goal: "Get the first 20 people using the beta",
  tasks: [
    { id: "calls", label: "Talk to 5 customers", hours: 4, tone: "blue", pile: "this-week", why: "The fastest way to your first 20 users." },
    { id: "signup", label: "Fix the signup bug", hours: 3, tone: "sun", pile: "this-week", why: "People can't become users if they can't sign up." },
    { id: "onboarding", label: "Finish onboarding", hours: 5, tone: "lavender", pile: "this-week", why: "New users need to get started on their own." },
    { id: "backend", label: "Rebuild the backend", hours: 8, tone: "slate", pile: "later", why: "Come back to it once 20 people use the beta and it starts to strain." },
    { id: "logo", label: "Redesign the logo", hours: 4, tone: "sky", pile: "drop", why: "Nobody signs up because of a logo at this stage." },
  ] satisfies MondayTask[],
  status: {
    empty: "An empty 15 h week",
    pile: "24 h of 15 h · 9 h over",
    sorted: "12 of 15 h · it fits",
  },
  text: {
    empty: "This box is a founder's week: 15 hours. Pour in everything they want to do on Monday.",
    pile: "Everything poured in: 24 hours of work in a 15-hour week, 9 hours over. Something has to give.",
    sorted:
      "Sorted: three tasks fit this week, 12 of 15 hours. Rebuilding the backend waits, and the logo redesign is dropped.",
  },
} as const;

export const PILE_LABEL: Record<MondayPile, string> = {
  "this-week": "This week",
  later: "Later",
  drop: "Drop",
};

export const howItWorks = [
  {
    step: "01",
    title: "Tell us your goal and your hours",
    body: "Your stage, the one thing you most need to achieve next, and how many hours a week you really have. About two minutes.",
    status: "built",
  },
  {
    step: "02",
    title: "Pour in your week",
    body: "Add what's on your plate. The box fills up, and you see straight away whether it fits.",
    status: "built",
  },
  {
    step: "03",
    title: "Check a new idea before you say yes",
    body: "Describe it and drop it in. The AI argues it out from four sides and suggests: do it now, wait, or drop it.",
    status: "built",
  },
  {
    step: "04",
    title: "Get a week that fits, every Monday",
    body: "The AI sorts your whole pile into this week, later and drop, and can guess how long a task takes. You confirm every number and every move.",
    status: "built",
  },
] as const;

export const workingToday = [
  ["Set up your startup", "Your stage, your main goal and your weekly hours, confirmed by you."],
  ["Live week box", "See your week fill up as you type. Plain arithmetic, no AI."],
  ["The Monday sort", "Your list sorted into this week, later and drop, in a week that fits. You confirm every move."],
  ["Time guesses", "The AI can guess how long a task takes; only hours you confirm are counted."],
  ["Check a new idea", "Four AI reviewers argue it out and suggest do it now, wait or drop it, with reasons."],
] as const;

export const comingNext = [
  ["Push back and save", "Argue with a suggestion, then keep a record of what you decided and why."],
] as const;
