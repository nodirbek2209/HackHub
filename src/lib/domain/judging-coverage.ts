// Who has scored what (docs/02 > Publishing). Pure functions: no Prisma or
// Next.js imports. The overview, the ranking preview and the publish action
// all read judging completeness through here, so the three can't disagree.
//
// A scorecard is one judge's scores for one team. It's complete once it has a
// score for every criterion. The panel is every judge who has scored anything
// in the event.
//
// - A team with no complete scorecard is unscored: publishing is refused,
//   because a criterion nobody scored would count as 0 in a ranking that
//   can't be undone.
// - A team that some of the panel hasn't fully scored is uneven: its averages
//   come from fewer judges than other teams'. That's a warning, not a block.

export type CoverageTeam = { id: string; name: string };

/** How many criteria one judge has scored for one team. */
export type ScoreCard = { teamId: string; judgeId: string; scored: number };

export type TeamCoverage = {
  team: CoverageTeam;
  /** Judges who scored this team on every criterion. */
  complete: number;
};

export type JudgingCoverage = {
  /** Every submitted team, in the order given. */
  teams: TeamCoverage[];
  /** How many judges have scored anything in the event. */
  judges: number;
  /** Teams with at least one complete scorecard. */
  scoredTeams: number;
  /** Teams with no complete scorecard. */
  unscored: TeamCoverage[];
  /** Scored teams that part of the panel hasn't fully scored. */
  uneven: TeamCoverage[];
};

export function judgingCoverage({
  teams,
  criteriaCount,
  cards,
}: {
  /** The teams that submitted. Cards for any other team are ignored. */
  teams: CoverageTeam[];
  criteriaCount: number;
  cards: ScoreCard[];
}): JudgingCoverage {
  const teamIds = new Set(teams.map((t) => t.id));
  const panel = new Set<string>();
  const complete = new Map<string, number>();
  for (const card of cards) {
    if (!teamIds.has(card.teamId) || card.scored <= 0) continue;
    panel.add(card.judgeId);
    if (criteriaCount > 0 && card.scored >= criteriaCount) {
      complete.set(card.teamId, (complete.get(card.teamId) ?? 0) + 1);
    }
  }

  const rows = teams.map((team) => ({
    team,
    complete: complete.get(team.id) ?? 0,
  }));
  const unscored = rows.filter((row) => row.complete === 0);
  return {
    teams: rows,
    judges: panel.size,
    scoredTeams: rows.length - unscored.length,
    unscored,
    uneven: rows.filter(
      (row) => row.complete > 0 && row.complete < panel.size,
    ),
  };
}

/** Why publishing is refused while teams are unscored, or null. */
export function unscoredBlocker(
  unscoredTeams: number,
  submissions: number,
): string | null {
  if (unscoredTeams <= 0) return null;
  return `${unscoredTeams} of ${submissions} submitted ${submissions === 1 ? "team" : "teams"} ${unscoredTeams === 1 ? "has" : "have"} no complete scorecard yet. A judge has to score every criterion first.`;
}

/** The warning before publishing with uneven panels, or undefined. */
export function unevenPanelNote(
  unevenTeams: number,
  judges: number,
): string | undefined {
  if (unevenTeams <= 0) return undefined;
  return `${unevenTeams} ${unevenTeams === 1 ? "team wasn't" : "teams weren't"} fully scored by all ${judges} judges, so ${unevenTeams === 1 ? "its averages come" : "their averages come"} from fewer judges. Check with your judges first.`;
}
