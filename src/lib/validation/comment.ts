import { z } from "zod";

// A judge's comment on a team (J3). One comment per judge per team; saving it
// empty removes it, so an empty string is valid here.

export const MAX_COMMENT = 1000;

export const commentSchema = z.object({
  text: z
    .string({ error: "Enter a comment." })
    .trim()
    .max(MAX_COMMENT, `Keep the comment under ${MAX_COMMENT} characters.`),
});

/** The comment form's field as a plain string for commentSchema. */
export function readCommentForm(formData: FormData) {
  const text = formData.get("text");
  return { text: typeof text === "string" ? text : "" };
}
