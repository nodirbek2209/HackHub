// Whether judging is finished: every judge has scored every submitted team on
// every criterion (docs/02 > Scoring, Decision 10). Pure functions: no Prisma
// or Next.js imports. The publish action, the organizer overview, the
// readiness list and the ranking preview all read this one answer, so they
// can't disagree about what "scored" means.

/** How many criteria one judge has scored for one team: a "scorecard". */
export type ScorecardCount = {
  teamId: string;
  judgeId: string;
  count: number;
};

export type TeamCompleteness = {
  /** Judges who scored this team on every criterion. */
  judgesDone: number;
  judgesExpected: number;
  complete: boolean;
};

export type ScoringCompleteness = {
  judges: number;
  teams: number;
  /** Judges × submitted teams: the scorecards that should exist. */
  expectedCards: number;
  completeCards: number;
  complete: boolean;
  byTeam: Record<string, TeamCompleteness>;
};

/**
 * Judging is complete when there is at least one judge, at least one criterion
 * and one submitted team, and every judge has scored every submitted team on
 * every criterion. Scores from users who are no longer judges, and for teams
 * that aren't in `teamIds`, are ignored.
 */
export function scoringCompleteness({
  judgeIds,
  teamIds,
  criterionCount,
  cards,
}: {
  judgeIds: string[];
  /** Teams with a submission. */
  teamIds: string[];
  criterionCount: number;
  cards: ScorecardCount[];
}): ScoringCompleteness {
  const judges = new Set(judgeIds);
  const done = new Map<string, number>();
  for (const card of cards) {
    if (!judges.has(card.judgeId) || card.count < criterionCount) continue;
    done.set(card.teamId, (done.get(card.teamId) ?? 0) + 1);
  }

  const byTeam: Record<string, TeamCompleteness> = {};
  let completeCards = 0;
  for (const teamId of teamIds) {
    const judgesDone = Math.min(done.get(teamId) ?? 0, judges.size);
    completeCards += judgesDone;
    byTeam[teamId] = {
      judgesDone,
      judgesExpected: judges.size,
      complete: criterionCount > 0 && judgesDone === judges.size,
    };
  }

  const expectedCards = judges.size * teamIds.length;
  return {
    judges: judges.size,
    teams: teamIds.length,
    expectedCards,
    completeCards,
    complete:
      criterionCount > 0 &&
      expectedCards > 0 &&
      completeCards === expectedCards,
    byTeam,
  };
}

/** Raw scores → one count per judge and team, for `scoringCompleteness`. */
export function cardsFromScores(
  scores: { teamId: string; judgeId: string }[],
): ScorecardCount[] {
  const counts = new Map<string, ScorecardCount>();
  for (const { teamId, judgeId } of scores) {
    const key = `${teamId}:${judgeId}`;
    const card = counts.get(key) ?? { teamId, judgeId, count: 0 };
    card.count += 1;
    counts.set(key, card);
  }
  return [...counts.values()];
}

/** The blocker's wording: what is missing, in numbers an organizer can act on. */
export function incompleteScoringMessage(c: ScoringCompleteness): string {
  if (c.judges === 0) {
    return "Make at least one user a judge before publishing.";
  }
  const missing = c.expectedCards - c.completeCards;
  return `Scoring isn't finished: ${missing} of ${c.expectedCards} scorecards are missing. Every judge scores every submitted team on every criterion.`;
}
