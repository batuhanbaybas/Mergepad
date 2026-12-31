// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { collectItems } from "./items";
import type { Mention, Target } from "./types";

const repository = {
  provider: "github" as const,
  host: "github.com",
  id: "1",
  fullName: "acme/api",
  url: "https://github.com/acme/api",
  isPrivate: true,
  description: null,
};
const target: Target = { repository, watched: true };
const mention: Mention = {
  id: "m",
  repository,
  number: 4,
  title: "T",
  actor: "lin",
  at: 100,
};
const none = { open: 0, more: false, unchecked: 0, waiting: [], others: [] };

describe("collectItems", () => {
  it("drops a mention once its request is seen to have ended", () => {
    const read = (readAt: number, more = false) =>
      collectItems(
        [{ target, readAt, data: { ...none, more } }],
        [mention],
      ).length;
    expect(read(200_000)).toBe(0);
    // Read before the mention, or only in part: nothing is known.
    expect(read(50_000)).toBe(1);
    expect(read(200_000, true)).toBe(1);
  });
});
