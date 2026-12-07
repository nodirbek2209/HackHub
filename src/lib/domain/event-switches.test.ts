import { describe, expect, it } from "vitest";

import {
  SWITCH_MESSAGES,
  criteriaAreSet,
  criteriaStatus,
  publishBlocker,
  registrationBlocker,
  submissionsBlocker,
} from "@/lib/domain/event-switches";
import { scoringCompleteness } from "@/lib/domain/scoring-completeness";

// docs/08 > Event overview; docs/02 > Publishing, Decisions 3 and 6. TC-123.

const event = (submissionsOpen: boolean, resultsPublished: boolean) => ({
  submissionsOpen,
  resultsPublished,
});
const demoCriteria = [
  { weightPercent: 50 },
  { weightPercent: 30 },
  { weightPercent: 20 },
];

describe("criteriaAreSet", () => {
  it("needs at least one criterion", () => {
    expect(criteriaAreSet([])).toBe(false);
  });

  it("needs the weights to total exactly 100%", () => {
    expect(criteriaAreSet(demoCriteria)).toBe(true);
    expect(criteriaAreSet([{ weightPercent: 100 }])).toBe(true);
    expect(criteriaAreSet([{ weightPercent: 50 }, { weightPercent: 40 }])).toBe(
      false,
    );
  });
});

describe("criteriaStatus", () => {
  it("reads Not set, Set or Locked", () => {
    expect(criteriaStatus([], 0)).toBe("Not set");
    expect(criteriaStatus(demoCriteria, 0)).toBe("Set: weights total 100%");
    expect(criteriaStatus(demoCriteria, 1)).toBe("Locked");
  });
});

describe("registrationBlocker", () => {
  it("allows either direction until results are published", () => {
    expect(registrationBlocker(event(false, false))).toBeNull();
    expect(registrationBlocker(event(true, false))).toBeNull();
  });

  it("refuses once results are published", () => {
    expect(registrationBlocker(event(false, true))).toBe(
      SWITCH_MESSAGES.published,
    );
  });
});

describe("submissionsBlocker", () => {
  it("opens and closes freely before any score exists", () => {
    expect(submissionsBlocker(event(false, false), true, 0)).toBeNull();
    expect(submissionsBlocker(event(true, false), false, 0)).toBeNull();
  });

  it("can't reopen once any score exists", () => {
    expect(submissionsBlocker(event(false, false), true, 1)).toBe(
      "Judges have started scoring, so submissions can't reopen.",
    );
  });

  it("can still close while scores exist", () => {
    expect(submissionsBlocker(event(true, false), false, 3)).toBeNull();
  });

  it("refuses any change once results are published", () => {
    expect(submissionsBlocker(event(false, true), true, 0)).toBe(
      SWITCH_MESSAGES.published,
    );
    expect(submissionsBlocker(event(false, true), false, 0)).toBe(
      SWITCH_MESSAGES.published,
    );
  });
});

describe("publishBlocker", () => {
  const NO_SUBMISSIONS =
    "You can publish once at least one team has submitted and submissions are closed.";

  it("allows publishing once submissions closed after teams submitted, with criteria set", () => {
    expect(publishBlocker(event(false, false), demoCriteria, true)).toBeNull();
  });

  it("refuses an event whose submissions never opened (closed, nobody submitted)", () => {
    expect(publishBlocker(event(false, false), demoCriteria, false)).toBe(
      NO_SUBMISSIONS,
    );
  });

  it("refuses while submissions are open, submitted or not", () => {
    expect(publishBlocker(event(true, false), demoCriteria, true)).toBe(
      "Close submissions first.",
    );
    expect(publishBlocker(event(true, false), demoCriteria, false)).toBe(
      "Close submissions first.",
    );
  });

  it("refuses without criteria", () => {
    expect(publishBlocker(event(false, false), [], true)).toBe(
      "Set the judging criteria first.",
    );
  });

  it("refuses while judging is incomplete, and names how many scorecards are missing", () => {
    const scoring = scoringCompleteness({
      judgeIds: ["j1", "j2"],
      teamIds: ["t1"],
      criterionCount: 2,
      cards: [{ teamId: "t1", judgeId: "j1", count: 2 }],
    });
    expect(
      publishBlocker(event(false, false), demoCriteria, true, scoring),
    ).toMatch(/1 of 2 scorecards are missing/);
  });

  it("allows publishing once judging is complete", () => {
    const scoring = scoringCompleteness({
      judgeIds: ["j1"],
      teamIds: ["t1"],
      criterionCount: 2,
      cards: [{ teamId: "t1", judgeId: "j1", count: 2 }],
    });
    expect(
      publishBlocker(event(false, false), demoCriteria, true, scoring),
    ).toBeNull();
  });

  it("checks the earlier rules before the scoring rule", () => {
    const none = scoringCompleteness({
      judgeIds: [],
      teamIds: [],
      criterionCount: 0,
      cards: [],
    });
    expect(publishBlocker(event(true, false), demoCriteria, true, none)).toBe(
      "Close submissions first.",
    );
  });

  it("asks to close submissions before anything else", () => {
    expect(publishBlocker(event(true, false), [], false)).toBe(
      "Close submissions first.",
    );
  });

  it("asks for a submission before asking for criteria", () => {
    expect(publishBlocker(event(false, false), [], false)).toBe(NO_SUBMISSIONS);
  });

  it("can't be undone or repeated", () => {
    expect(publishBlocker(event(false, true), demoCriteria, true)).toBe(
      SWITCH_MESSAGES.published,
    );
    expect(publishBlocker(event(false, true), demoCriteria, false)).toBe(
      SWITCH_MESSAGES.published,
    );
  });
});
