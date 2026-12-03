"use client";

import { useActionState, useRef } from "react";

import { createDraftAction, type FormState } from "@/app/intake/actions";
import { EMPTY_FORM_VALUES } from "@/lib/strategic-context/types";

import { ContextFields } from "./context-fields";
import { FormAlert } from "./form-alert";
import { useFocusFirstInvalid } from "./use-focus-first-invalid";

const initialState: FormState = { message: null, fieldErrors: {}, values: null, outcomeUnknown: false };

export function IntakeForm() {
  const [state, formAction, pending] = useActionState(createDraftAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, state);

  return (
    <form ref={formRef} action={formAction} className="space-y-10" aria-describedby="intake-status">
      <ContextFields values={state.values ?? EMPTY_FORM_VALUES} errors={state.fieldErrors} />
      <div id="intake-status" className="space-y-4">
        <FormAlert message={state.message} />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex w-full items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-ink-soft disabled:opacity-60 sm:w-auto"
        >
          {pending ? "Creating your draft…" : "Create draft"}
        </button>
        <p className="text-sm text-muted">
          Nothing is final yet. You will review and confirm the draft on the next step.
        </p>
      </div>
    </form>
  );
}
