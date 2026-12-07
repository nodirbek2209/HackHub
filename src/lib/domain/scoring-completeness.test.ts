import { describe, expect, it } from "vitest";

import {
  cardsFromScores,
  incompleteScoringMessage,
  scoringCompleteness,
} from "@/lib/domain/scoring-completeness";

const judgeIds = ["j1", "j2"];
const teamIds = ["t1", "t2"];

function card(teamId: string, judgeId: string, count: number) {
  return { teamId, judgeId, count };
}

const everything = [
  card("t1", "j1", 3),
  card("t1", "j2", 3),
  card("t2", "j1", 3),
  card("t2", "j2", 3),
];

describe("scoringCompleteness", () => {
  it("is complete when every judge scored every team on every criterion", () => {
    const c = scoringCompleteness({
      judgeIds,
      teamIds,
      criterionCount: 3,
      cards: everything,
    });
    expect(c.complete).toBe(true);
    expect(c.expectedCards).toBe(4);
    expect(c.completeCards).toBe(4);
    expect(c.byTeam.t1).toEqual({
      judgesDone: 2,
      judgesExpected: 2,
      complete: true,
    });
  });

  it("is incomplete when one judge skipped a criterion", () => {
    const c = scoringCompleteness({
      judgeIds,
      teamIds,
      criterionCount: 3,
      cards: [...everything.slice(0, 3), card("t2", "j2", 2)],
    });
    expect(c.complete).toBe(false);
    expect(c.completeCards).toBe(3);
    expect(c.byTeam.t2.complete).toBe(false);
    expect(c.byTeam.t2.judgesDone).toBe(1);
    expect(c.byTeam.t1.complete).toBe(true);
  });

  it("is incomplete when only one of two judges scored", () => {
    const c = scoringCompleteness({
      judgeIds,
      teamIds,
      criterionCount: 3,
      cards: everything.filter((x) => x.judgeId === "j1"),
    });
    expect(c.complete).toBe(false);
    expect(c.byTeam.t1.judgesDone).toBe(1);
  });

  it("is never complete without judges, teams or criteria", () => {
    const base = { judgeIds, teamIds, criterionCount: 3, cards: everything };
    expect(scoringCompleteness({ ...base, judgeIds: [] }).complete).toBe(false);
    expect(scoringCompleteness({ ...base, teamIds: [] }).complete).toBe(false);
    expect(scoringCompleteness({ ...base, criterionCount: 0 }).complete).toBe(
      false,
    );
  });

  it("ignores scores from users who are not judges and for other teams", () => {
    const c = scoringCompleteness({
      judgeIds: ["j1"],
      teamIds: ["t1"],
      criterionCount: 1,
      cards: [card("t1", "gone", 1), card("other", "j1", 1)],
    });
    expect(c.complete).toBe(false);
    expect(c.completeCards).toBe(0);
  });

  it("counts a criterion scored more than the criteria count as done, once", () => {
    const c = scoringCompleteness({
      judgeIds: ["j1"],
      teamIds: ["t1"],
      criterionCount: 2,
      cards: [card("t1", "j1", 5)],
    });
    expect(c.complete).toBe(true);
    expect(c.completeCards).toBe(1);
  });
});

describe("cardsFromScores", () => {
  it("counts scores per judge and team", () => {
    const cards = cardsFromScores([
      { teamId: "t1", judgeId: "j1" },
      { teamId: "t1", judgeId: "j1" },
      { teamId: "t1", judgeId: "j2" },
    ]);
    expect(cards).toEqual([
      { teamId: "t1", judgeId: "j1", count: 2 },
      { teamId: "t1", judgeId: "j2", count: 1 },
    ]);
  });
});

describe("incompleteScoringMessage", () => {
  it("asks for a judge when there are none", () => {
    const c = scoringCompleteness({
      judgeIds: [],
      teamIds,
      criterionCount: 3,
      cards: [],
    });
    expect(incompleteScoringMessage(c)).toMatch(/at least one user a judge/);
  });

  it("says how many scorecards are missing", () => {
    const c = scoringCompleteness({
      judgeIds,
      teamIds,
      criterionCount: 3,
      cards: everything.slice(0, 3),
    });
    expect(incompleteScoringMessage(c)).toMatch(/1 of 4 scorecards/);
  });
});
