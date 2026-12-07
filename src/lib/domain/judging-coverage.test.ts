import { describe, expect, it } from "vitest";

import {
  judgingCoverage,
  unevenPanelNote,
  unscoredBlocker,
  type ScoreCard,
} from "./judging-coverage";

// docs/02 > Publishing. Three criteria, so a complete scorecard has 3 scores.

const X = { id: "x", name: "Team X" };
const Y = { id: "y", name: "Team Y" };
const Z = { id: "z", name: "Team Z" };
const card = (teamId: string, judgeId: string, scored: number): ScoreCard => ({
  teamId,
  judgeId,
  scored,
});
const cover = (cards: ScoreCard[], teams = [X, Y, Z]) =>
  judgingCoverage({ teams, criteriaCount: 3, cards });

describe("judgingCoverage", () => {
  it("with no scores, every submitted team is unscored", () => {
    const c = cover([]);
    expect(c.scoredTeams).toBe(0);
    expect(c.judges).toBe(0);
    expect(c.unscored.map((r) => r.team.name)).toEqual([
      "Team X",
      "Team Y",
      "Team Z",
    ]);
    expect(c.uneven).toEqual([]);
  });

  it("a team is scored once one judge has scored every criterion", () => {
    const c = cover([card("x", "a", 3), card("y", "a", 3), card("z", "a", 3)]);
    expect(c.scoredTeams).toBe(3);
    expect(c.unscored).toEqual([]);
    expect(c.uneven).toEqual([]);
    expect(c.judges).toBe(1);
  });

  it("a partial scorecard doesn't count as scored", () => {
    const c = cover([card("x", "a", 3), card("y", "a", 2)], [X, Y]);
    expect(c.scoredTeams).toBe(1);
    expect(c.unscored.map((r) => r.team.id)).toEqual(["y"]);
  });

  it("two partial scorecards don't add up to a complete one", () => {
    const c = cover([card("x", "a", 2), card("x", "b", 2)], [X]);
    expect(c.scoredTeams).toBe(0);
    expect(c.judges).toBe(2);
  });

  it("flags teams a judge on the panel hasn't fully scored", () => {
    // Judge a scored everyone; judge b scored only X.
    const c = cover([
      card("x", "a", 3),
      card("y", "a", 3),
      card("z", "a", 3),
      card("x", "b", 3),
    ]);
    expect(c.judges).toBe(2);
    expect(c.unscored).toEqual([]);
    expect(c.uneven).toEqual([
      { team: Y, complete: 1 },
      { team: Z, complete: 1 },
    ]);
  });

  it("a judge's partial scorecard makes that team uneven", () => {
    const c = cover(
      [card("x", "a", 3), card("y", "a", 3), card("x", "b", 3), card("y", "b", 1)],
      [X, Y],
    );
    expect(c.uneven.map((r) => r.team.id)).toEqual(["y"]);
  });

  it("an unscored team is reported once, as unscored, not as uneven too", () => {
    const c = cover([card("x", "a", 3), card("y", "a", 1)], [X, Y]);
    expect(c.unscored.map((r) => r.team.id)).toEqual(["y"]);
    expect(c.uneven).toEqual([]);
  });

  it("ignores scorecards for teams that didn't submit", () => {
    const c = cover([card("x", "a", 3), card("ghost", "b", 3)], [X]);
    expect(c.judges).toBe(1);
    expect(c.uneven).toEqual([]);
  });

  it("without criteria nothing is scored", () => {
    const c = judgingCoverage({
      teams: [X],
      criteriaCount: 0,
      cards: [card("x", "a", 1)],
    });
    expect(c.scoredTeams).toBe(0);
  });

  it("keeps the teams in the order given", () => {
    expect(cover([]).teams.map((r) => r.team.id)).toEqual(["x", "y", "z"]);
  });
});

describe("the messages", () => {
  it("unscoredBlocker is null once every team is scored", () => {
    expect(unscoredBlocker(0, 4)).toBeNull();
  });

  it("unscoredBlocker counts the teams, singular and plural", () => {
    expect(unscoredBlocker(1, 1)).toBe(
      "1 of 1 submitted team has no complete scorecard yet. A judge has to score every criterion first.",
    );
    expect(unscoredBlocker(2, 5)).toMatch(/^2 of 5 submitted teams have no/);
  });

  it("unevenPanelNote is undefined for even panels", () => {
    expect(unevenPanelNote(0, 3)).toBeUndefined();
  });

  it("unevenPanelNote counts the teams and the panel", () => {
    expect(unevenPanelNote(2, 3)).toBe(
      "2 teams weren't fully scored by all 3 judges, so their averages come from fewer judges. Check with your judges first.",
    );
  });
});
