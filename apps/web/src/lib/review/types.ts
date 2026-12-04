/**
 * Wire format of POST /strategic-contexts/{id}/initiative-reviews (Milestone 3.1).
 *
 * The response is an AI proposal: the API fixes `status` to "proposal" and
 * `approval_required` to true. Capacity figures come from the deterministic engine;
 * every other text is model output and is rendered as plain text, never as HTML.
 */

import { isCapacityAssessment, type CapacityAssessment, type CommitmentIn } from "../capacity/types.ts";

export type Verdict = "DO" | "DEFER" | "DROP";
export type Source = "initiative" | "founder_evidence" | "strategic_context" | "capacity_engine" | "commitments";
export type Level = "low" | "medium" | "high";

export type InitiativeIn = {
  title: string;
  description: string;
  why_now: string;
  expected_benefit: string;
  /** null when the founder has no estimate. Text is forwarded so the API can reject it. */
  estimated_hours: number | string | null;
  evidence: string | null;
};

export type ReviewRequest = {
  context_version: number;
  week: string;
  existing: CommitmentIn[];
  initiative: InitiativeIn;
};

export type AnalystFindings = {
  headline: string;
  leaning: Verdict;
  capacity_reading: string;
  evidence_assessment: { claim: string; source: Source; strength: "strong" | "moderate" | "weak" | "unsupported" }[];
  opportunity_cost: string;
  at_risk_commitment_ids: string[];
  evidence_gaps: string[];
};

export type StrategistFindings = {
  headline: string;
  leaning: Verdict;
  alignment: "direct" | "indirect" | "weak" | "none" | "conflicts";
  alignment_rationale: string;
  goal_impact: string;
  distraction_risk: Level;
  distraction_rationale: string;
  dependencies: string[];
  constraint_conflicts: string[];
};

export type Objection = {
  point: string;
  severity: "minor" | "major" | "critical";
  target: "initiative" | "founder_claim" | "strategist" | "analyst";
};

export type SkepticFindings = {
  headline: string;
  leaning: Verdict;
  strongest_case_for: string;
  objections: Objection[];
  unsupported_assumptions: string[];
  missing_evidence: string[];
  alternatives: string[];
};

export type VerifierFinding = {
  concern: "capacity" | "evidence" | "alignment" | "consistency" | "overconfidence" | "fabrication" | "other";
  severity: "info" | "warning" | "blocking";
  detail: string;
};

export type VerifierFindings = { verdict_supported: boolean; summary: string; findings: VerifierFinding[] };

export type Recommendation = {
  verdict: Verdict;
  executive_summary: string;
  strategic_alignment: string;
  capacity_impact: string;
  opportunity_cost: string;
  evidence: { statement: string; source: Source }[];
  assumptions: string[];
  missing_evidence: string[];
  objections: string[];
  uncertainty: { level: Level; reasons: string[] };
  what_would_change: string[];
  paused_commitment_ids: string[];
};

export type InitiativeReview = {
  kind: "ai_recommendation";
  status: "proposal";
  approval_required: true;
  disclaimer: string;
  model: string;
  context: { id: string; version: number };
  capacity: CapacityAssessment;
  recommendation: Recommendation;
  agents: {
    analyst: AnalystFindings;
    strategist: StrategistFindings;
    skeptic: SkepticFindings;
    verifier: VerifierFindings;
  };
  validation: { checks: string[]; revisions: number };
  trace: string[];
};

// --- Shape checks: the API is ours, but its answer crosses a process boundary ---------

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isString = (v: unknown): v is string => typeof v === "string";
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every(isString);
const oneOf =
  <T extends string>(values: readonly T[]) =>
  (v: unknown): v is T =>
    (values as readonly unknown[]).includes(v);
const listOf =
  <T>(check: (v: unknown) => v is T) =>
  (v: unknown): v is T[] =>
    Array.isArray(v) && v.every(check);

const isVerdict = oneOf<Verdict>(["DO", "DEFER", "DROP"]);
const isLevel = oneOf<Level>(["low", "medium", "high"]);
const isSource = oneOf<Source>(["initiative", "founder_evidence", "strategic_context", "capacity_engine", "commitments"]);

const isGrade = (v: unknown): v is AnalystFindings["evidence_assessment"][number] =>
  isRecord(v) && isString(v.claim) && isSource(v.source) && oneOf(["strong", "moderate", "weak", "unsupported"])(v.strength);

const isObjection = (v: unknown): v is Objection =>
  isRecord(v) &&
  isString(v.point) &&
  oneOf(["minor", "major", "critical"])(v.severity) &&
  oneOf(["initiative", "founder_claim", "strategist", "analyst"])(v.target);

const isFinding = (v: unknown): v is VerifierFinding =>
  isRecord(v) &&
  isString(v.detail) &&
  oneOf(["info", "warning", "blocking"])(v.severity) &&
  oneOf(["capacity", "evidence", "alignment", "consistency", "overconfidence", "fabrication", "other"])(v.concern);

const isEvidence = (v: unknown): v is Recommendation["evidence"][number] =>
  isRecord(v) && isString(v.statement) && isSource(v.source);

function isAnalyst(v: unknown): v is AnalystFindings {
  return (
    isRecord(v) &&
    isString(v.headline) &&
    isVerdict(v.leaning) &&
    isString(v.capacity_reading) &&
    listOf(isGrade)(v.evidence_assessment) &&
    isString(v.opportunity_cost) &&
    isStrings(v.at_risk_commitment_ids) &&
    isStrings(v.evidence_gaps)
  );
}

function isStrategist(v: unknown): v is StrategistFindings {
  return (
    isRecord(v) &&
    isString(v.headline) &&
    isVerdict(v.leaning) &&
    oneOf(["direct", "indirect", "weak", "none", "conflicts"])(v.alignment) &&
    isString(v.alignment_rationale) &&
    isString(v.goal_impact) &&
    isLevel(v.distraction_risk) &&
    isString(v.distraction_rationale) &&
    isStrings(v.dependencies) &&
    isStrings(v.constraint_conflicts)
  );
}

function isSkeptic(v: unknown): v is SkepticFindings {
  return (
    isRecord(v) &&
    isString(v.headline) &&
    isVerdict(v.leaning) &&
    isString(v.strongest_case_for) &&
    listOf(isObjection)(v.objections) &&
    isStrings(v.unsupported_assumptions) &&
    isStrings(v.missing_evidence) &&
    isStrings(v.alternatives)
  );
}

function isVerifier(v: unknown): v is VerifierFindings {
  return isRecord(v) && typeof v.verdict_supported === "boolean" && isString(v.summary) && listOf(isFinding)(v.findings);
}

function isRecommendation(v: unknown): v is Recommendation {
  return (
    isRecord(v) &&
    isVerdict(v.verdict) &&
    isString(v.executive_summary) &&
    isString(v.strategic_alignment) &&
    isString(v.capacity_impact) &&
    isString(v.opportunity_cost) &&
    listOf(isEvidence)(v.evidence) &&
    isStrings(v.assumptions) &&
    isStrings(v.missing_evidence) &&
    isStrings(v.objections) &&
    isRecord(v.uncertainty) &&
    isLevel(v.uncertainty.level) &&
    isStrings(v.uncertainty.reasons) &&
    isStrings(v.what_would_change) &&
    isStrings(v.paused_commitment_ids)
  );
}

export function isInitiativeReview(v: unknown): v is InitiativeReview {
  return (
    isRecord(v) &&
    v.kind === "ai_recommendation" &&
    v.status === "proposal" &&
    v.approval_required === true &&
    isString(v.disclaimer) &&
    isString(v.model) &&
    isRecord(v.context) &&
    isString(v.context.id) &&
    typeof v.context.version === "number" &&
    isCapacityAssessment(v.capacity) &&
    isRecommendation(v.recommendation) &&
    isRecord(v.agents) &&
    isAnalyst(v.agents.analyst) &&
    isStrategist(v.agents.strategist) &&
    isSkeptic(v.agents.skeptic) &&
    isVerifier(v.agents.verifier) &&
    isRecord(v.validation) &&
    isStrings(v.validation.checks) &&
    typeof v.validation.revisions === "number" &&
    isStrings(v.trace)
  );
}

/** GET /ai/status: whether reviews can run, and with which model. */
export type AiStatus = { configured: boolean; model: string | null; provider: "OpenAI" | null };

export function isAiStatus(v: unknown): v is AiStatus {
  return (
    isRecord(v) &&
    typeof v.configured === "boolean" &&
    (v.model === null || isString(v.model)) &&
    (v.provider === null || v.provider === "OpenAI")
  );
}
