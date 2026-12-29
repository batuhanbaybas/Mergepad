import { describe, expect, it } from "vitest";
import { parsePatch } from "../parsePatch";
import { isOnLine, unplaced } from "./anchor";
import type { LineComment } from "./types";

const hunks = parsePatch("@@ -1,2 +1,2 @@\n same\n-old\n+new\n@@ -9 +9 @@\n last");
const comment = (change: Partial<LineComment>): LineComment => ({
  author: "kim",
  avatarUrl: null,
  body: "hm",
  createdAt: "",
  path: "a",
  side: "new",
  line: null,
  position: null,
  thread: null,
  ...change,
});

describe("line comments", () => {
  it("counts positions across hunk headers", () => {
    expect(hunks.flatMap((h) => h.lines).map((l) => l.position)).toEqual([
      1, 2, 3, 5,
    ]);
  });

  it("finds the line by number and side, or by position", () => {
    const [, removed, added] = hunks[0].lines;
    const onOld = comment({ side: "old", line: 2 });
    expect(isOnLine(onOld, removed)).toBe(true);
    expect(isOnLine(onOld, added)).toBe(false);
    expect(isOnLine(comment({ position: 3 }), added)).toBe(true);
  });

  it("keeps comments that no line matches", () => {
    expect(unplaced([comment({ line: 50 })], hunks)).toHaveLength(1);
  });
});
