"use server";

import type { CapacityAssessment } from "@/lib/capacity/types";
import {
  isRetryable,
  liveCheckRequest,
  MAX_EXISTING,
  placeFieldErrors,
  requestFromValues,
  reviewFailureMessage,
  type ReviewFieldErrors,
  type ReviewFormValues,
} from "@/lib/review/form";
import type { InitiativeReview } from "@/lib/review/types";
import { assessCapacity, reviewInitiative } from "@/lib/strategic-context/api-client";
import { isContextId } from "@/lib/strategic-context/types";

/**
 * Live AI review. A public POST endpoint like every Server Action, so everything it is
 * given is re-checked. It asks the API for a review and returns it: nothing is stored,
 * changed or approved here, and the model key never leaves the API.
 */

export type ReviewOutcome =
  | { ok: true; review: InitiativeReview }
  | { ok: false; message: string; code: string | null; retryable: boolean; fieldErrors: ReviewFieldErrors };

const isText = (v: unknown): v is string => typeof v === "string" && v.length <= 5000;
const isRow = (v: unknown) =>
  typeof v === "object" && v !== null && isText((v as Record<string, unknown>).description) && isText((v as Record<string, unknown>).hours);

function isFormValues(v: unknown): v is ReviewFormValues {
  if (typeof v !== "object" || v === null) return false;
  const values = v as Record<string, unknown>;
  const initiative = values.initiative as Record<string, unknown> | null;
  return (
    isText(values.week) &&
    Array.isArray(values.existing) &&
    values.existing.length <= MAX_EXISTING &&
    values.existing.every(isRow) &&
    typeof initiative === "object" &&
    initiative !== null &&
    ["title", "description", "whyNow", "benefit", "hours", "evidence"].every((k) => isText(initiative[k]))
  );
}

export async function reviewInitiativeAction(
  contextId: string,
  contextVersion: number,
  values: ReviewFormValues,
): Promise<ReviewOutcome> {
  if (!isContextId(contextId) || !Number.isInteger(contextVersion) || contextVersion < 1 || !isFormValues(values)) {
    return {
      ok: false,
      message: "This request was not valid. Reload the page and try again.",
      code: null,
      retryable: false,
      fieldErrors: {},
    };
  }

  const { body, rowOfExisting } = requestFromValues(values, contextVersion);
  const result = await reviewInitiative(contextId, body);
  if (result.ok) return { ok: true, review: result.data };

  if (result.kind === "validation") {
    const { fieldErrors, unplaced } = placeFieldErrors(result.fields, rowOfExisting);
    return {
      ok: false,
      message: [result.message, ...unplaced].join(" "),
      code: result.code,
      retryable: false,
      fieldErrors,
    };
  }
  return {
    ok: false,
    message: reviewFailureMessage(result.kind, result.code, result.message),
    code: result.code,
    retryable: isRetryable(result.kind, result.code),
    fieldErrors: {},
  };
}

/**
 * The live week bar: the free, deterministic capacity check (no AI), re-run as the
 * founder types. Returns null when the inputs can't be checked yet (for example a
 * half-typed number); the bar then keeps its last good state.
 */
export async function liveWeekAction(
  contextId: string,
  contextVersion: number,
  values: ReviewFormValues,
  withIdea: boolean,
): Promise<CapacityAssessment | null> {
  if (!isContextId(contextId) || !Number.isInteger(contextVersion) || contextVersion < 1 || !isFormValues(values)) {
    return null;
  }
  const result = await assessCapacity(contextId, liveCheckRequest(values, contextVersion, withIdea === true));
  return result.ok ? result.data : null;
}
