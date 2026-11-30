import { MessageSquareTextIcon } from "lucide-react";

// Judges' comments on one team (J3). The team sees them without names, once
// results are published; organizers see who wrote each one.

export type TeamComment = { id: string; text: string; judgeName?: string | null };

export function TeamComments({
  comments,
  showJudges = false,
}: {
  comments: TeamComment[];
  showJudges?: boolean;
}) {
  if (comments.length === 0) {
    return <p className="text-sm text-muted-foreground">No judge left a comment.</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {comments.map((c, i) => (
        <li key={c.id} className="flex gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <MessageSquareTextIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0">
            <p className="font-medium">
              {showJudges ? (c.judgeName?.trim() || "Judge") : `Judge ${i + 1}`}
            </p>
            <p className="mt-1 whitespace-pre-line break-words">{c.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
