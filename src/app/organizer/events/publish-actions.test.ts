import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Role } from "@/generated/prisma/enums";

// publishResults (#12): the server refuses to publish an event nobody
// submitted to, even though its submissions are "closed" (they never opened).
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
  user: { findUnique: vi.fn(), findMany: vi.fn() },
  team: { findMany: vi.fn() },
  score: { groupBy: vi.fn() },
  event: { findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), update: vi.fn() },
  criterion: { findMany: vi.fn() },
  submission: { count: vi.fn() },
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
  // Two judges and two submitted teams; by default every judge finished both.
  db.user.findMany.mockResolvedValue([{ id: "judge-1" }, { id: "judge-2" }]);
  db.team.findMany.mockResolvedValue([{ id: "team-1" }, { id: "team-2" }]);
  db.score.groupBy.mockResolvedValue(
    ["team-1", "team-2"].flatMap((teamId) =>
      ["judge-1", "judge-2"].map((judgeId) => ({
        teamId,
        judgeId,
        _count: { _all: 2 },
      })),
    ),
  );
});

describe("publishResults", () => {
  it("refuses an event with no submissions, and writes nothing", async () => {
    db.submission.count.mockResolvedValue(0);
    expect(await publishResults("event-1")).toEqual({
      ok: false,
      formError:
        "You can publish once at least one team has submitted and submissions are closed.",
    });
    expect(db.submission.count).toHaveBeenCalledWith({
      where: { team: { eventId: "event-1" } },
    });
    expect(db.event.update).not.toHaveBeenCalled();
  });

  it("publishes once a team has submitted and submissions are closed", async () => {
    db.submission.count.mockResolvedValue(2);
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
    db.submission.count.mockResolvedValue(3);
    expect(await publishResults("event-1")).toMatchObject({
      ok: false,
      formError: "Close submissions first.",
    });
    expect(db.event.update).not.toHaveBeenCalled();
  });

  it("refuses while a judge hasn't scored every criterion, and writes nothing", async () => {
    db.submission.count.mockResolvedValue(2);
    db.score.groupBy.mockResolvedValue([
      { teamId: "team-1", judgeId: "judge-1", _count: { _all: 2 } },
      { teamId: "team-1", judgeId: "judge-2", _count: { _all: 2 } },
      { teamId: "team-2", judgeId: "judge-1", _count: { _all: 2 } },
      { teamId: "team-2", judgeId: "judge-2", _count: { _all: 1 } },
    ]);
    expect(await publishResults("event-1")).toMatchObject({
      ok: false,
      formError: expect.stringContaining("1 of 4 scorecards are missing"),
    });
    expect(db.event.update).not.toHaveBeenCalled();
  });

  it("refuses an event with no judges", async () => {
    db.submission.count.mockResolvedValue(2);
    db.user.findMany.mockResolvedValue([]);
    expect(await publishResults("event-1")).toEqual({
      ok: false,
      formError: "Make at least one user a judge before publishing.",
    });
    expect(db.event.update).not.toHaveBeenCalled();
  });

  it("reads the judges and scorecards of this event only", async () => {
    db.submission.count.mockResolvedValue(2);
    await publishResults("event-1");
    expect(db.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { role: "JUDGE" } }),
    );
    expect(db.score.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { team: { eventId: "event-1", submission: { isNot: null } } },
      }),
    );
  });

  it("refuses a participant before reading anything", async () => {
    signInAs("PARTICIPANT");
    await expect(publishResults("event-1")).rejects.toThrow("NEXT_REDIRECT");
    expect(db.submission.count).not.toHaveBeenCalled();
    expect(db.event.update).not.toHaveBeenCalled();
  });
});
