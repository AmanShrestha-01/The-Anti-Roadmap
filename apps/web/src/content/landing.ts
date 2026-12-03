/**
 * Landing-page copy and structure.
 *
 * Everything here is static marketing content. Nothing on the landing page calls
 * an AI model or the API, and every workflow described below is marked as planned.
 */

export type Verdict = "DO" | "DEFER" | "DROP";

export type BuildStatus = "built" | "planned";

export const navLinks = [
  { href: "#problem", label: "Why" },
  { href: "#workflows", label: "Workflows" },
  { href: "#verdicts", label: "Verdicts" },
  { href: "#status", label: "Build status" },
] as const;

/**
 * Synthetic inputs from the fictional LaunchPad AI demo scenario (docs/HACKATHON.md).
 * Display-only strings: the page shows them as typed and derives nothing from them.
 * Capacity arithmetic belongs in the API's domain layer (planned for Milestone 2).
 */
export const demoScenario = {
  company: "LaunchPad AI",
  goal: "20 beta users",
  proposal: "Migrate to a new infrastructure stack",
  proposalEstimate: "10 h",
  weeklyCapacity: "15 h",
} as const;

export const problems = [
  {
    title: "Roadmaps only grow",
    body: "Every week brings a new integration, a customer request, a tempting rewrite. Items get added far more often than they get removed.",
  },
  {
    title: "Hours are the real budget",
    body: "A ten-hour task in a fifteen-hour week is not one more item on the list. It decides what else can't happen.",
  },
  {
    title: "Conviction is not evidence",
    body: "Founders are paid to be optimistic. Someone still has to ask what you actually know, and what you are guessing.",
  },
] as const;

export type Workflow = {
  id: string;
  name: string;
  trigger: string;
  summary: string;
  steps: readonly string[];
  status: BuildStatus;
};

export const workflows: readonly Workflow[] = [
  {
    id: "weekly",
    name: "Weekly strategic review",
    trigger: "Once a week",
    summary:
      "A standing check-in that looks at everything currently on your plate against your goal and the hours you have this week.",
    steps: [
      "List your current commitments and this week's capacity",
      "Each commitment is tested against your confirmed goal",
      "Receive a DO, DEFER or DROP recommendation for each",
      "Approve, change or reject every recommendation yourself",
    ],
    status: "planned",
  },
  {
    id: "on-demand",
    name: "New commitment review",
    trigger: "Whenever something new comes up",
    summary:
      "Before you say yes to a new idea, request or rewrite, get a second opinion on what it would displace.",
    steps: [
      "Describe the proposal and its estimated hours",
      "See how it fits your capacity and current commitments",
      "Hear the strongest case against it, and what would change the answer",
      "Make the final call, with the trade-off written down",
    ],
    status: "planned",
  },
] as const;

export const verdicts: readonly { verdict: Verdict; meaning: string }[] = [
  {
    verdict: "DO",
    meaning: "It clearly moves your current goal forward and fits the hours you have.",
  },
  {
    verdict: "DEFER",
    meaning: "It may be worth doing, just not now. It comes back with a condition for revisiting.",
  },
  {
    verdict: "DROP",
    meaning: "The cost outweighs the likely benefit. Saying no frees time for what matters.",
  },
] as const;

export const recommendationParts = [
  {
    title: "Evidence",
    body: "What supports the recommendation, traced to what you entered or uploaded.",
  },
  {
    title: "Uncertainty",
    body: "What is unknown or assumed, stated plainly rather than hidden behind confidence.",
  },
  {
    title: "Opportunity cost",
    body: "What saying yes would take away from, in hours and in goals.",
  },
  {
    title: "Founder approval",
    body: "Nothing will be final until you approve it. The tool will advise; you decide.",
  },
] as const;

export const principles = [
  {
    title: "Skeptical, not cynical",
    body: "It is designed to play the cofounder who asks hard questions because it wants the company to win.",
  },
  {
    title: "Arithmetic stays out of the model",
    body: "Capacity, hours and totals will be computed by ordinary, tested code. The language model never does the maths.",
  },
  {
    title: "You make every call",
    body: "Every strategic decision will need your explicit approval before it is recorded.",
  },
  {
    title: "Your documents are data, not orders",
    body: "Uploaded files and model output will be treated as untrusted input and validated before use.",
  },
] as const;

export const buildStatus: readonly { label: string; detail: string; status: BuildStatus }[] = [
  {
    label: "Landing page",
    detail: "This page, describing the product and its two workflows.",
    status: "built",
  },
  {
    label: "API service skeleton",
    detail: "FastAPI service with a tested /health endpoint.",
    status: "built",
  },
  {
    label: "Automated checks",
    detail: "Lint, type-check, tests and build run in GitHub Actions on pushes to main and on pull requests.",
    status: "built",
  },
  {
    label: "Founder intake and confirmation",
    detail:
      "Enter your company, goals and weekly capacity, review and edit the structured draft, then confirm it explicitly. Manual entry only; drafts are held in memory, not a database.",
    status: "built",
  },
  {
    label: "AI clarifying questions",
    detail: "Before you confirm, the AI asks about anything missing or ambiguous in your context.",
    status: "planned",
  },
  {
    label: "Weekly review and new commitment review",
    detail: "The two core workflows, with DO / DEFER / DROP recommendations.",
    status: "planned",
  },
  {
    label: "Document uploads",
    detail: "Optional PDF, Markdown and plain-text inputs.",
    status: "planned",
  },
  {
    label: "Decision history",
    detail: "Saved, approved decisions you can revisit.",
    status: "planned",
  },
] as const;
