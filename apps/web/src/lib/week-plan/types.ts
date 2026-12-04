/**
 * Wire types for the Monday Sort API (ADR-026), with shape checks for its answers.
 * `estimated_hours` always means hours the founder entered or confirmed.
 */

import { isFigure } from "../capacity/types.ts";
import type { Figure } from "../capacity/types";

export type Pile = "this_week" | "later" | "drop";
export const PILES: readonly Pile[] = ["this_week", "later", "drop"];

export type PlanItemIn = { id: string; title: string; estimated_hours: number | string | null; pile: Pile | null };
export type WeekPlanRequest = { context_version: number; items: PlanItemIn[] };

export type PlanItemOut = { id: string; title: string; estimated_hours: number | null; pile: Pile | null };

export type WeekPlanFigures = {
  unit: "hours_per_week";
  capacity: Figure;
  all_work: Figure;
  all_over: Figure;
  this_week: Figure;
  this_week_free: Figure;
  this_week_over: Figure;
  later: Figure;
  drop: Figure;
  unsorted: Figure;
  fits: boolean | null;
};

export type WeekPlanAssessment = {
  context: { id: string; version: number };
  items: PlanItemOut[];
  figures: WeekPlanFigures;
  unestimated: string[];
  unsorted: string[];
};

export type EstimateGuess = { id: string; low_hours: number; likely_hours: number; high_hours: number; basis: string };

export type EstimateGuesses = {
  kind: "ai_estimate_guess";
  status: "suggestion";
  confirmation_required: true;
  model: string;
  guesses: EstimateGuess[];
  disclaimer: string;
};

export type Placement = { id: string; pile: Pile; reason: string };

export type WeekSort = {
  kind: "ai_week_sort";
  status: "proposal";
  approval_required: true;
  model: string;
  placements: Placement[];
  summary: string;
  assessment: WeekPlanAssessment;
  checks: string[];
  retried: boolean;
  disclaimer: string;
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isString = (v: unknown): v is string => typeof v === "string";
const isHours = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const isPile = (v: unknown): v is Pile => PILES.includes(v as Pile);
const isStringList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isString);

function isItem(v: unknown): v is PlanItemOut {
  return (
    isRecord(v) &&
    isString(v.id) &&
    isString(v.title) &&
    (v.estimated_hours === null || isHours(v.estimated_hours)) &&
    (v.pile === null || isPile(v.pile))
  );
}

const FIGURES = ["capacity", "all_work", "all_over", "this_week", "this_week_free", "this_week_over", "later", "drop", "unsorted"] as const;

export function isWeekPlanAssessment(v: unknown): v is WeekPlanAssessment {
  if (!isRecord(v) || !isRecord(v.figures) || !isRecord(v.context)) return false;
  const f = v.figures;
  return (
    isString(v.context.id) &&
    typeof v.context.version === "number" &&
    Array.isArray(v.items) &&
    v.items.every(isItem) &&
    f.unit === "hours_per_week" &&
    FIGURES.every((k) => isFigure(f[k])) &&
    (f.fits === null || typeof f.fits === "boolean") &&
    isStringList(v.unestimated) &&
    isStringList(v.unsorted)
  );
}

function isGuess(v: unknown): v is EstimateGuess {
  return (
    isRecord(v) &&
    isString(v.id) &&
    isHours(v.low_hours) &&
    isHours(v.likely_hours) &&
    isHours(v.high_hours) &&
    v.low_hours <= v.likely_hours &&
    v.likely_hours <= v.high_hours &&
    isString(v.basis)
  );
}

/** Only labelled suggestions that still need the founder's confirmation are accepted. */
export function isEstimateGuesses(v: unknown): v is EstimateGuesses {
  return (
    isRecord(v) &&
    v.kind === "ai_estimate_guess" &&
    v.status === "suggestion" &&
    v.confirmation_required === true &&
    isString(v.model) &&
    Array.isArray(v.guesses) &&
    v.guesses.every(isGuess) &&
    isString(v.disclaimer)
  );
}

function isPlacement(v: unknown): v is Placement {
  return isRecord(v) && isString(v.id) && isPile(v.pile) && isString(v.reason);
}

/** Only labelled proposals awaiting the founder are accepted. */
export function isWeekSort(v: unknown): v is WeekSort {
  return (
    isRecord(v) &&
    v.kind === "ai_week_sort" &&
    v.status === "proposal" &&
    v.approval_required === true &&
    isString(v.model) &&
    Array.isArray(v.placements) &&
    v.placements.every(isPlacement) &&
    isString(v.summary) &&
    isWeekPlanAssessment(v.assessment) &&
    isStringList(v.checks) &&
    typeof v.retried === "boolean" &&
    isString(v.disclaimer)
  );
}
