import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  scoringCompleteness,
  type ScoringCompleteness,
} from "@/lib/domain/scoring-completeness";

// Loads what scoringCompleteness() needs for one event (docs/07 > lib/queries).
// Judges are every user with the Judge role: there is no per-event assignment,
// every judge scores every submitted team (docs/02 > Scoring). It takes the
// client as a parameter so the publish action can read it inside its
// transaction, under the event's row lock, and the pages can pass `prisma`.

type Db = Pick<Prisma.TransactionClient, "user" | "team" | "score">;

export async function getScoringCompleteness(
  db: Db,
  eventId: string,
  criterionCount: number,
): Promise<ScoringCompleteness> {
  const [judges, teams, cards] = await Promise.all([
    db.user.findMany({ where: { role: "JUDGE" }, select: { id: true } }),
    db.team.findMany({
      where: { eventId, submission: { isNot: null } },
      select: { id: true },
    }),
    db.score.groupBy({
      by: ["teamId", "judgeId"],
      where: { team: { eventId, submission: { isNot: null } } },
      _count: { _all: true },
    }),
  ]);

  return scoringCompleteness({
    judgeIds: judges.map((j) => j.id),
    teamIds: teams.map((t) => t.id),
    criterionCount,
    cards: cards.map((c) => ({
      teamId: c.teamId,
      judgeId: c.judgeId,
      count: c._count._all,
    })),
  });
}
