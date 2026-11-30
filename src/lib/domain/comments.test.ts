import { describe, expect, it } from "vitest";

import { commentBlockedReason, COMMENT_MESSAGES, teamCanReadComments } from "./comments";

describe("commentBlockedReason", () => {
  it("allows comments while judging: submissions closed, results not published", () => {
    expect(commentBlockedReason({ submissionsOpen: false, resultsPublished: false })).toBeNull();
  });

  it("blocks while submissions are open", () => {
    expect(commentBlockedReason({ submissionsOpen: true, resultsPublished: false })).toBe(
      COMMENT_MESSAGES.submissionsOpen,
    );
  });

  it("blocks once results are published", () => {
    expect(commentBlockedReason({ submissionsOpen: false, resultsPublished: true })).toBe(
      COMMENT_MESSAGES.published,
    );
  });
});

describe("teamCanReadComments", () => {
  it("shows comments to the team only after results are published", () => {
    expect(teamCanReadComments({ resultsPublished: false })).toBe(false);
    expect(teamCanReadComments({ resultsPublished: true })).toBe(true);
  });
});
