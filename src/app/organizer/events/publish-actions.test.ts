import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Role } from "@/generated/prisma/enums";

// publishResults (#12): the server refuses to publish an event nobody
// submitted to, even though its submissions are "closed" (they never opened),
// and one where a submitted team has no complete scorecard.
// The real guards and rules run against a mocked session and database.

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const auth = vi.fn();
vi.mock("@/auth", () => ({ auth: () => auth() }));

const db = {
  user: { findUnique: vi.fn() },
  event: { findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), update: vi.fn() },
  criterion: { findMany: vi.fn() },
  team: { findMany: vi.fn() },
  score: { groupBy: vi.fn() },
  $queryRaw: vi.fn(),
};
vi.mock("@/lib/prisma", () => ({
  prisma: {
    ...db,
    $transaction: (fn: (tx: typeof db) => Promise<unknown>) => fn(db),
  },
}));

const { publishResults } =
  await import("@/app/organizer/events/[eventId]/actions");

function signInAs(role: Role) {
  auth.mockResolvedValue({ user: { id: "user-1" } });
  db.user.findUnique.mockResolvedValue({
    id: "user-1",
    email: "organizer@hackhub.test",
    role,
  });
}

/** Two criteria (below), so a complete scorecard has 2 scores. */
const TEAMS = [
  { id: "team-a", name: "Alpha" },
  { id: "team-b", name: "Beta" },
];
const card = (teamId: string, judgeId: string, scored: number) => ({
  teamId,
  judgeId,
  _count: { _all: scored },
});

const CLOSED = {
  registrationOpen: true,
  submissionsOpen: false,
  resultsPublished: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  signInAs("ORGANIZER");
  // user-1 created it: only the event's own organizer can publish.
  db.event.findUnique.mockResolvedValue({
    id: "event-1",
    createdById: "user-1",
    ...CLOSED,
  });
  db.event.findUniqueOrThrow.mockResolvedValue(CLOSED);
  db.criterion.findMany.mockResolvedValue([
    { weightPercent: 60 },
    { weightPercent: 40 },
  ]);
  db.team.findMany.mockResolvedValue(TEAMS);
  db.score.groupBy.mockResolvedValue([
    card("team-a", "judge-1", 2),
    card("team-b", "judge-1", 2),
  ]);
});

describe("publishResults", () => {
  it("refuses an event with no submissions, and writes nothing", async () => {
    db.team.findMany.mockResolvedValue([]);
    db.score.groupBy.mockResolvedValue([]);
    expect(await publishResults("event-1")).toEqual({
      ok: false,
      formError:
        "You can publish once at least one team has submitted and submissions are closed.",
    });
    expect(db.team.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { eventId: "event-1", submission: { isNot: null } },
      }),
    );
    expect(db.event.update).not.toHaveBeenCalled();
  });

  it("refuses while a submitted team has no complete scorecard, and writes nothing", async () => {
    // Beta's only scorecard has 1 of the 2 criteria.
    db.score.groupBy.mockResolvedValue([
      card("team-a", "judge-1", 2),
      card("team-b", "judge-1", 1),
    ]);
    expect(await publishResults("event-1")).toEqual({
      ok: false,
      formError:
        "1 of 2 submitted teams has no complete scorecard yet. A judge has to score every criterion first.",
    });
    expect(db.event.update).not.toHaveBeenCalled();
  });

  it("publishes with uneven panels: a second judge who scored one team doesn't block", async () => {
    db.score.groupBy.mockResolvedValue([
      card("team-a", "judge-1", 2),
      card("team-b", "judge-1", 2),
      card("team-a", "judge-2", 2),
    ]);
    expect(await publishResults("event-1")).toMatchObject({ ok: true });
    expect(db.event.update).toHaveBeenCalledTimes(1);
  });

  it("publishes once every submitted team is scored and submissions are closed", async () => {
    expect(await publishResults("event-1")).toEqual({
      ok: true,
      message: "Results published.",
    });
    expect(db.event.update).toHaveBeenCalledWith({
      where: { id: "event-1" },
      data: { resultsPublished: true },
    });
  });

  it("still refuses while submissions are open", async () => {
    db.event.findUniqueOrThrow.mockResolvedValue({
      ...CLOSED,
      submissionsOpen: true,
    });
    expect(await publishResults("event-1")).toMatchObject({
      ok: false,
      formError: "Close submissions first.",
    });
    expect(db.event.update).not.toHaveBeenCalled();
  });

  it("refuses a participant before reading anything", async () => {
    signInAs("PARTICIPANT");
    await expect(publishResults("event-1")).rejects.toThrow("NEXT_REDIRECT");
    expect(db.team.findMany).not.toHaveBeenCalled();
    expect(db.event.update).not.toHaveBeenCalled();
  });
});
