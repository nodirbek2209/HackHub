"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";

import { SavedTick } from "@/components/feedback/saved-tick";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/lib/action-state";
import { useActionResult } from "@/lib/forms/use-action-result";
import { MAX_COMMENT } from "@/lib/validation/comment";

// A judge's comment on a team (J3), under the scorecard. One box: saving it
// empty removes the comment. The value is controlled, so it survives React's
// form reset after the action returns.

export function CommentForm({
  action,
  initial,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** This judge's saved comment, or "" when there is none. */
  initial: string;
}) {
  const [text, setText] = useState(initial);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await action(prev, formData);
      if (result?.ok) setSavedAt(Date.now());
      return result;
    },
    null,
  );

  useActionResult(state, (result) => {
    if (result.ok) toast.success(result.message);
  });

  const error =
    state?.ok === false ? state.fieldErrors?.text?.[0] : undefined;
  const tooLong = text.trim().length > MAX_COMMENT;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state?.ok === false && state.formError && (
        <Alert variant="destructive">
          <AlertDescription>{state.formError}</AlertDescription>
        </Alert>
      )}
      <Field data-invalid={Boolean(error) || tooLong}>
        <FieldLabel htmlFor="comment-text">Comment for the team</FieldLabel>
        <Textarea
          id="comment-text"
          name="text"
          rows={4}
          className="min-h-28"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={Boolean(error) || tooLong}
          aria-describedby={error ? "comment-help comment-error" : "comment-help"}
        />
        <FieldDescription id="comment-help" aria-live="polite" className="tabular-nums">
          {text.trim().length} / {MAX_COMMENT} characters. The team sees it, without your name,
          once results are published. Organizers see it with your name. Clear the box and save to
          remove it.
        </FieldDescription>
        <FieldError id="comment-error">{error}</FieldError>
      </Field>
      <div className="flex items-center gap-3">
        <Button
          type="submit"
          variant="outline"
          disabled={pending || tooLong}
          aria-busy={pending}
          className="h-11 md:h-9"
        >
          {pending ? "Saving…" : "Save comment"}
        </Button>
        <SavedTick savedAt={savedAt} className="hidden md:inline-flex" />
      </div>
    </form>
  );
}

/** A judge's comment when it can't be changed any more. */
export function CommentView({ text, reason }: { text: string; reason: string }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{reason}</p>
      {text ? (
        <p className="max-w-prose rounded-xl border px-3 py-2.5 text-sm whitespace-pre-line break-words">
          {text}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">You didn&apos;t leave a comment.</p>
      )}
    </div>
  );
}
