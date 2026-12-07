import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  judgingCoverage,
  type JudgingCoverage,
} from "@/lib/domain/judging-coverage";

// Loads an event's submitted teams and scorecards and works out the judging
// coverage. Takes the client to read with, so the publish action can call it
// inside its transaction, under the event's row lock.

type Db = Pick<Prisma.TransactionClient, "team" | "score">;

export async function getJudgingCoverage(
  db: Db,
  eventId: string,
  criteriaCount: number,
): Promise<JudgingCoverage> {
  const [teams, cards] = await Promise.all([
    db.team.findMany({
      where: { eventId, submission: { isNot: null } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    // One row per judge and submitted team: how many criteria that judge scored.
    db.score.groupBy({
      by: ["teamId", "judgeId"],
      where: { team: { eventId, submission: { isNot: null } } },
      _count: { _all: true },
    }),
  ]);

  return judgingCoverage({
    teams,
    criteriaCount,
    cards: cards.map((card) => ({
      teamId: card.teamId,
      judgeId: card.judgeId,
      scored: card._count._all,
    })),
  });
}
