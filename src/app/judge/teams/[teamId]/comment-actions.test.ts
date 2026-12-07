import { beforeEach, describe, expect, it, vi } from "vitest";

import { COMMENT_MESSAGES } from "@/lib/domain/comments";

// saveComment (J3): only judges, only on submitted teams, only while scoring
// is open; one comment per judge per team, and an empty box removes it.
// Guards and Prisma are mocked; notFound() throws like the real one.

vi.mock("server-only", () => ({}));

const requireRole = vi.fn();
vi.mock("@/lib/auth/dal", () => ({
  requireRole: (...roles: unknown[]) => requireRole(...roles),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: vi.fn(),
}));
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => revalidatePath(...a) }));

const tx = {
  $queryRaw: vi.fn(),
  team: { findUnique: vi.fn() },
  comment: { upsert: vi.fn(), deleteMany: vi.fn() },
};
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: (fn: (t: typeof tx) => Promise<unknown>) => fn(tx),
  },
}));

const { saveComment } = await import("./actions");

function form(text: string) {
  const data = new FormData();
  data.append("text", text);
  return data;
}

const judgingTeam = {
  submission: { id: "sub-1" },
  event: { submissionsOpen: false, resultsPublished: false },
};

beforeEach(() => {
  requireRole.mockReset().mockResolvedValue({ id: "judge-1", role: "JUDGE" });
  revalidatePath.mockReset();
  tx.$queryRaw.mockReset().mockResolvedValue([]);
  tx.team.findUnique.mockReset().mockResolvedValue(judgingTeam);
  tx.comment.upsert.mockReset().mockResolvedValue({ id: "c-1" });
  tx.comment.deleteMany.mockReset().mockResolvedValue({ count: 1 });
});

describe("saveComment", () => {
  it("saves the judge's one comment on the team, trimmed", async () => {
    const result = await saveComment("team-1", null, form("  Great demo, add tests.  "));

    expect(requireRole).toHaveBeenCalledWith("JUDGE");
    expect(tx.comment.upsert).toHaveBeenCalledWith({
      where: { judgeId_teamId: { judgeId: "judge-1", teamId: "team-1" } },
      update: { text: "Great demo, add tests." },
      create: { judgeId: "judge-1", teamId: "team-1", text: "Great demo, add tests." },
      select: { id: true },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/judge", "layout");
    expect(result).toEqual({ ok: true, message: COMMENT_MESSAGES.saved });
  });

  it("removes the comment when the box is saved empty", async () => {
    const result = await saveComment("team-1", null, form("   "));

    expect(tx.comment.upsert).not.toHaveBeenCalled();
    expect(tx.comment.deleteMany).toHaveBeenCalledWith({
      where: { judgeId: "judge-1", teamId: "team-1" },
    });
    expect(result).toEqual({ ok: true, message: COMMENT_MESSAGES.removed });
  });

  it("refuses a comment over 1000 characters", async () => {
    const result = await saveComment("team-1", null, form("x".repeat(1001)));

    expect(result).toMatchObject({ ok: false, fieldErrors: { text: [expect.any(String)] } });
    expect(tx.comment.upsert).not.toHaveBeenCalled();
  });

  it("refuses while submissions are open", async () => {
    tx.team.findUnique.mockResolvedValue({
      ...judgingTeam,
      event: { submissionsOpen: true, resultsPublished: false },
    });

    const result = await saveComment("team-1", null, form("Nice"));

    expect(result).toMatchObject({ ok: false, formError: COMMENT_MESSAGES.submissionsOpen });
    expect(tx.comment.upsert).not.toHaveBeenCalled();
  });

  it("refuses after results are published", async () => {
    tx.team.findUnique.mockResolvedValue({
      ...judgingTeam,
      event: { submissionsOpen: false, resultsPublished: true },
    });

    const result = await saveComment("team-1", null, form("Nice"));

    expect(result).toMatchObject({ ok: false, formError: COMMENT_MESSAGES.published });
    expect(tx.comment.deleteMany).not.toHaveBeenCalled();
  });

  it("refuses a team without a submission", async () => {
    tx.team.findUnique.mockResolvedValue({ ...judgingTeam, submission: null });

    const result = await saveComment("team-1", null, form("Nice"));

    expect(result).toMatchObject({ ok: false, formError: COMMENT_MESSAGES.noSubmission });
  });

  it("shows the not-found page for an unknown team", async () => {
    tx.team.findUnique.mockResolvedValue(null);

    await expect(saveComment("nope", null, form("Nice"))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("leaves non-judges to requireRole's redirect", async () => {
    requireRole.mockRejectedValue(new Error("NEXT_REDIRECT"));

    await expect(saveComment("team-1", null, form("Nice"))).rejects.toThrow("NEXT_REDIRECT");
    expect(tx.team.findUnique).not.toHaveBeenCalled();
  });
});
