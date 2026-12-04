/**
 * Words for a live AI review. Display only: no hours are calculated here. Model text is
 * shown as plain text by the components; this file only chooses labels.
 * Type-only imports, so `node --test` can run this file directly.
 */

import type { ClaimStatus, InitiativeReview, Level, Source, Verdict } from "./types";

export const SOURCE_LABEL: Record<Source, string> = {
  initiative: "Your proposal",
  founder_evidence: "Your evidence",
  strategic_context: "Your confirmed context",
  capacity_engine: "Capacity check (code)",
  commitments: "Your commitments",
  founder_challenge: "Your challenge (unverified unless noted)",
};

/** How a point from the founder's challenge was checked: only against their own data. */
export const CLAIM_STATUS_LABEL: Record<ClaimStatus, string> = {
  consistent_with_data: "Matches what you entered",
  contradicted_by_data: "Conflicts with what you entered",
  unverified_claim: "Your claim · not verified",
};

export const LEVEL_LABEL: Record<Level, string> = {
  low: "Low uncertainty",
  medium: "Medium uncertainty",
  high: "High uncertainty",
};

export const VERDICT_MEANING: Record<Verdict, string> = {
  DO: "Worth committing to this week.",
  DEFER: "Worth doing, but not now.",
  DROP: "Not worth doing for the current goal.",
};

/** The verdict as a founder would say it. */
export const VERDICT_PLAIN: Record<Verdict, string> = {
  DO: "Do it now",
  DEFER: "Not now, later",
  DROP: "Drop it",
};

export type ReviewerRole = "analyst" | "strategist" | "skeptic" | "verifier";

/**
 * Your AI review team. One model plays all four; the names make each voice easy to tell
 * apart. Short names that read the same in most languages.
 */
export const REVIEWERS: Record<ReviewerRole, { name: string; role: string; job: string }> = {
  analyst: { name: "Maya", role: "Analyst", job: "checks the hours" },
  strategist: { name: "Tom", role: "Strategist", job: "checks your goal" },
  skeptic: { name: "Sam", role: "Skeptic", job: "argues the other side" },
  verifier: { name: "Vera", role: "Verifier", job: "checks the facts" },
};

/** "Maya, your analyst". */
export const reviewerTitle = (role: ReviewerRole) => `${REVIEWERS[role].name}, your ${REVIEWERS[role].role.toLowerCase()}`;

/**
 * "gpt-6-luna" → "GPT-6 Luna", "gpt-5.4-mini" → "GPT-5.4 Mini". The id always comes from
 * the API (the model actually configured), never from a constant here.
 */
export function modelDisplayName(id: string): string {
  const parts = id.trim().split("-").filter(Boolean);
  if (parts.length === 0) return id;
  if (parts[0].toLowerCase() === "gpt" && parts.length > 1) {
    const [, version, ...rest] = parts;
    return [`GPT-${version}`, ...rest.map(title)].join(" ");
  }
  return parts.map(title).join(" ");
}

const title = (word: string) => (/^[a-z]/.test(word) ? word.charAt(0).toUpperCase() + word.slice(1) : word);

const NODE_LABEL: Record<string, string> = {
  prepare_context: "Capacity check",
  analyst: "Maya (analyst)",
  strategist: "Tom (strategist)",
  skeptic: "Sam (skeptic)",
  synthesize: "Team answer",
  verifier: "Vera (verifier)",
  validate: "Code validation",
  revise: "Sent back for revision",
  assess_challenge: "Maya weighs your points",
  reconsider: "Tom reconsiders",
};

export const traceLabel = (node: string): string => NODE_LABEL[node] ?? node;

/** Commitment ids the reviewers used, back to the founder's own descriptions. */
export function commitmentName(review: InitiativeReview, id: string): string {
  const match = review.capacity.existing.find((c) => c.id === id);
  return match ? match.description : id;
}

/** One sentence for screen readers when the result appears. */
export function reviewAnnouncement(review: InitiativeReview): string {
  const r = review.recommendation;
  return `AI recommendation: ${r.verdict}. ${LEVEL_LABEL[r.uncertainty.level]}. A proposal only; nothing has been approved.`;
}
