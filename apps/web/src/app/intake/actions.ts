"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import {
  confirmStrategicContext,
  createStrategicContext,
  getStrategicContext,
  updateStrategicContext,
  type ApiFailure,
} from "@/lib/strategic-context/api-client";
import { detailsFromFormValues, formValuesFromFormData } from "@/lib/strategic-context/form-data";
import { isContextId, type FieldErrors, type FormValues } from "@/lib/strategic-context/types";

/**
 * Server Actions for founder intake. Each one is a public POST endpoint, so every
 * argument (including ids and versions bound in the browser) is re-validated here.
 * There is no authentication yet (see docs/ARCHITECTURE.md, known limitations).
 */

export type FormState = {
  message: string | null;
  fieldErrors: FieldErrors;
  /** What the founder typed, so a failed submission does not wipe the form. */
  values: FormValues | null;
  /** The write may or may not have been applied; offer a check instead of a verdict. */
  outcomeUnknown: boolean;
};

export type ConfirmState = { message: string | null; outcomeUnknown: boolean };

/** Where a draft stands now, without its contents. */
export type DraftCheck =
  | { ok: true; version: number; status: "draft" | "confirmed" }
  | { ok: false; message: string };

const MISSING_DRAFT =
  "This draft no longer exists. Drafts are kept in the API's memory and are lost when it restarts. Start a new intake.";

function isVersion(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1;
}

function messageFor(result: ApiFailure): string {
  if (result.kind === "not_found") return MISSING_DRAFT;
  if (result.code === "version_conflict") {
    // Also the answer to re-sending a save that timed out but went through.
    return "This draft has changed since this page loaded, either in another tab or because an earlier save went through. Reload the page to see the saved version. Anything not in it was not saved.";
  }
  if (result.code === "already_confirmed") {
    return "This strategic context is already confirmed and can no longer be edited.";
  }
  return result.message;
}

export async function createDraftAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = formValuesFromFormData(formData);
  const result = await createStrategicContext(detailsFromFormValues(values));
  if (!result.ok) {
    return {
      message: messageFor(result),
      fieldErrors: result.fieldErrors,
      values,
      outcomeUnknown: result.outcomeUnknown,
    };
  }
  // Outside any try/catch: redirect() works by throwing.
  redirect(`/intake/${result.data.id}`);
}

export async function saveDraftAction(
  contextId: string,
  version: number,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = formValuesFromFormData(formData);
  if (!isContextId(contextId) || !isVersion(version)) {
    return {
      message: "This request was not valid. Reload the page and try again.",
      fieldErrors: {},
      values,
      outcomeUnknown: false,
    };
  }
  const result = await updateStrategicContext(contextId, version, detailsFromFormValues(values));
  if (!result.ok) {
    if (result.code === "already_confirmed") refresh();
    return {
      message: messageFor(result),
      fieldErrors: result.fieldErrors,
      values,
      outcomeUnknown: result.outcomeUnknown,
    };
  }
  // Re-render the page from the API so the summary shows the newly saved version.
  refresh();
  return { message: null, fieldErrors: {}, values: null, outcomeUnknown: false };
}

export async function confirmDraftAction(
  contextId: string,
  version: number,
  _previous: ConfirmState,
  formData: FormData,
): Promise<ConfirmState> {
  if (!isContextId(contextId) || !isVersion(version)) {
    return { message: "This request was not valid. Reload the page and try again.", outcomeUnknown: false };
  }
  // The checkbox is the founder's explicit statement; never confirm without it.
  if (formData.get("acknowledge") !== "yes") {
    return {
      message: "Tick the box to confirm you have reviewed this strategic context.",
      outcomeUnknown: false,
    };
  }
  const result = await confirmStrategicContext(contextId, version);
  if (!result.ok) {
    // Already confirmed elsewhere: re-render to show the confirmed view. For a stale
    // version, keep the page so the founder reads the message and reloads deliberately.
    if (result.code === "already_confirmed") refresh();
    return { message: messageFor(result), outcomeUnknown: result.outcomeUnknown };
  }
  refresh();
  return { message: null, outcomeUnknown: false };
}

/**
 * Read-only: after a write whose outcome is unknown, report the draft's current version
 * and status so the founder can tell whether it went through. It does not re-render the
 * page, so unsaved text in the form is kept whatever the answer.
 */
export async function checkDraftAction(contextId: string): Promise<DraftCheck> {
  if (!isContextId(contextId)) {
    return { ok: false, message: "This request was not valid. Reload the page and try again." };
  }
  const result = await getStrategicContext(contextId);
  if (!result.ok) return { ok: false, message: messageFor(result) };
  return { ok: true, version: result.data.version, status: result.data.status };
}
