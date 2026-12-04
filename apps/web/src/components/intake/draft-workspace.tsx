"use client";

import { useActionState, useRef, useState } from "react";

import {
  confirmDraftAction,
  saveDraftAction,
  type ConfirmState,
  type FormState,
} from "@/app/intake/actions";
import { formValuesFromDetails, type StrategicContext } from "@/lib/strategic-context/types";

import { CheckSavedDraft } from "./check-saved-draft";
import { ContextFields } from "./context-fields";
import { ContextSummary, formatUtc } from "./context-summary";
import { FormAlert } from "./form-alert";
import { useFocusFirstInvalid } from "./use-focus-first-invalid";

const initialFormState: FormState = { message: null, fieldErrors: {}, values: null, outcomeUnknown: false };
const initialConfirmState: ConfirmState = { message: null, outcomeUnknown: false };

/**
 * Review, edit and confirm a draft. The page re-mounts this component (keyed by
 * version) after every save, so the summary and the confirm button always refer to
 * the version the API holds. Confirmation is blocked while the editor has unsaved
 * edits, so the founder can only confirm what the summary shows.
 */
export function DraftWorkspace({ context }: { context: StrategicContext }) {
  const [dirty, setDirty] = useState(false);
  // Changing the key re-mounts the editor with the saved values and no error state.
  const [editorKey, setEditorKey] = useState(0);
  const [confirmState, confirmAction, confirming] = useActionState(
    confirmDraftAction.bind(null, context.id, context.version),
    initialConfirmState,
  );

  function discard() {
    setEditorKey((key) => key + 1);
    setDirty(false);
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
      <section aria-labelledby="summary-title" className="space-y-6 lg:sticky lg:top-24">
        <div className="rounded-2xl border border-line bg-white/70 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="summary-title" className="font-display font-semibold text-2xl text-ink">
              Your draft
            </h2>
            <p className="font-mono text-xs uppercase tracking-wider text-muted">
              Version {context.version} · saved {formatUtc(context.updated_at)}
            </p>
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            This is exactly what will be confirmed. Check every line.
          </p>
          <div className="mt-4">
            <ContextSummary details={context.details} />
          </div>
        </div>

        <form
          action={confirmAction}
          aria-labelledby="confirm-title"
          className="space-y-4 rounded-2xl border border-ink/20 bg-paper-2 p-6"
        >
          <h2 id="confirm-title" className="font-display font-semibold text-2xl text-ink">
            Confirm
          </h2>
          <label className="flex items-start gap-3 text-sm text-ink">
            <input
              type="checkbox"
              name="acknowledge"
              value="yes"
              required
              disabled={dirty}
              className="mt-0.5 size-4 accent-ink"
            />
            <span>
              I have reviewed version {context.version} of this strategic context and confirm it
              reflects my company today.
            </span>
          </label>
          {dirty ? (
            <p className="text-sm text-ink-soft">
              You have unsaved edits. Save or discard them before confirming.
            </p>
          ) : null}
          <FormAlert message={confirmState.message} />
          {confirmState.outcomeUnknown ? (
            <CheckSavedDraft contextId={context.id} version={context.version} subject="confirmation" />
          ) : null}
          <button
            type="submit"
            disabled={dirty || confirming}
            className="inline-flex w-full items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-50"
          >
            {confirming ? "Confirming…" : "Confirm strategic context"}
          </button>
          <p className="text-xs text-muted">
            Once confirmed, this context is final and can no longer be edited.
          </p>
        </form>
      </section>

      <DraftEditor
        key={editorKey}
        context={context}
        dirty={dirty}
        onEdit={() => setDirty(true)}
        onDiscard={discard}
      />
    </div>
  );
}

type DraftEditorProps = {
  context: StrategicContext;
  dirty: boolean;
  onEdit: () => void;
  onDiscard: () => void;
};

function DraftEditor({ context, dirty, onEdit, onDiscard }: DraftEditorProps) {
  const [state, saveAction, saving] = useActionState(
    saveDraftAction.bind(null, context.id, context.version),
    initialFormState,
  );
  // After a failed save, keep what the founder typed instead of the saved values.
  const values = state.values ?? formValuesFromDetails(context.details);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, state);

  return (
    <section aria-labelledby="edit-title">
      <h2 id="edit-title" className="font-display font-semibold text-3xl text-ink">
        Edit the draft
      </h2>
      <p className="mt-2 text-ink-soft">
        Change anything that is wrong or missing, then save. Saving creates a new version.
      </p>
      <form ref={formRef} action={saveAction} onChange={onEdit} className="mt-8 space-y-10">
        <ContextFields values={values} errors={state.fieldErrors} />
        <div className="space-y-4">
          <FormAlert message={state.message} />
          {state.outcomeUnknown ? (
            <CheckSavedDraft contextId={context.id} version={context.version} subject="changes" />
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-ink-soft disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
            <button
              type="button"
              onClick={onDiscard}
              disabled={saving || !dirty}
              className="inline-flex items-center justify-center rounded-full border border-ink/20 px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-ink/50 disabled:opacity-50"
            >
              Discard edits
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
