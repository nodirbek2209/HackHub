import type * as React from "react";

import { EmptyState } from "@/components/feedback/empty-state";
import { RankingTable } from "@/components/ranking/ranking-table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { JudgingCoverage } from "@/lib/domain/judging-coverage";
import type { EventRanking } from "@/lib/queries/ranking";

// The organizer's ranking preview (docs/08 > Ranking preview, O5). The page
// loads the ranking with getEventRanking() and handles the "Not ready" state
// (submissions open or no criteria) before rendering this. Above the table it
// names the teams that still block publishing (no complete scorecard) and the
// ones part of the judging panel hasn't fully scored.

type Props = {
  ranking: EventRanking;
  /** Who has scored what; left out once the results are published. */
  coverage?: JudgingCoverage;
  /** Slot for the "Publish results" button, which belongs to #12. */
  actions?: React.ReactNode;
};

export function RankingPreviewTable({ ranking, coverage, actions }: Props) {
  const { ranked, unranked, scoreCount } = ranking;
  const unscored = coverage?.unscored ?? [];
  const uneven = coverage?.uneven ?? [];

  return (
    <div className="flex flex-col gap-4">
      {unscored.length > 0 && (
        <Alert>
          <AlertTitle>Still to score before you can publish</AlertTitle>
          <AlertDescription>
            No judge has scored every criterion for:{" "}
            {unscored.map((row) => row.team.name).join(", ")}.
          </AlertDescription>
        </Alert>
      )}
      {coverage && uneven.length > 0 && (
        <Alert>
          <AlertTitle>Not fully scored by every judge</AlertTitle>
          <AlertDescription>
            {coverage.judges} judges have scored in this event. These teams
            have fewer complete scorecards, so their averages come from fewer
            judges:{" "}
            {uneven
              .map((row) => `${row.team.name} (${row.complete})`)
              .join(", ")}
            .
          </AlertDescription>
        </Alert>
      )}

      {scoreCount === 0 && ranked.length > 0 && (
        <p className="text-muted-foreground">No scores yet.</p>
      )}

      {ranked.length > 0 ? (
        <RankingTable rows={ranked} linkMembers showJudgeCount />
      ) : (
        <EmptyState title="Nothing to rank yet">
          No team has submitted a project. Teams appear here once they submit.
        </EmptyState>
      )}

      {unranked.length > 0 && (
        <p className="text-sm">
          <span className="font-medium">Not ranked (no submission):</span>{" "}
          {unranked.map((team) => team.name).join(", ")}
        </p>
      )}

      <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
        <li>A criterion nobody scored counts as 0 for that team.</li>
        <li>Ties are broken by the highest-weight criterion, then the next.</li>
      </ul>

      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
