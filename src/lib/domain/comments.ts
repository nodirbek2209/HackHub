// Judge comments on teams (J3, docs/02 > Product rules > Comments). Only
// judges write them, one per judge per team, and they can edit or clear it.
// Judges comment while scoring is open: after submissions close and until the
// results are published. Organizers can read them at any time; the team reads
// them once the results are published, without the judges' names, the same
// way the ranking never shows individual judges.

export const COMMENT_MESSAGES = {
  submissionsOpen: "You can comment once the organizer closes submissions.",
  published: "Results are published, so comments can't be changed.",
  noSubmission: "This team has no submission, so it can't get a comment.",
  saved: "Comment saved.",
  removed: "Comment removed.",
} as const;

/** Why a judge can't write a comment now, or null when they can. */
export function commentBlockedReason(event: {
  submissionsOpen: boolean;
  resultsPublished: boolean;
}): string | null {
  if (event.resultsPublished) return COMMENT_MESSAGES.published;
  if (event.submissionsOpen) return COMMENT_MESSAGES.submissionsOpen;
  return null;
}

/** Whether the team may read its judges' comments. */
export function teamCanReadComments(event: { resultsPublished: boolean }) {
  return event.resultsPublished;
}
