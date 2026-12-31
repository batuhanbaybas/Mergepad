import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { settleRequest } from "./settle";
import type { Overview } from "./types";

const repository = { provider: "github" as const, host: "github.com", id: "1" };
const key = ["overview", "github", "github.com", "1"];
const request = {
  number: 4,
  title: "T",
  author: "ada",
  avatarUrl: null,
  updatedAt: "2026-12-01T00:00:00Z",
  sourceBranch: "fix",
  targetBranch: "main",
  isDraft: false,
};

describe("settleRequest", () => {
  it("drops a merged request and asks for the rest again", () => {
    const client = new QueryClient();
    client.setQueryData<Overview>(
      key,
      {
        open: 1,
        more: false,
        unchecked: 0,
        waiting: [{ ...request, reason: "reviewRequested" }],
        others: [],
      },
      { updatedAt: 5 },
    );
    settleRequest(client, repository, 4, true);
    expect(client.getQueryData<Overview>(key)).toMatchObject({
      open: 0,
      waiting: [],
    });
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    expect(client.getQueryState(key)?.dataUpdatedAt).toBe(5);
  });
});
