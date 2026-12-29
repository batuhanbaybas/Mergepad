import { describe, expect, it } from "vitest";
import type { ChangedFile } from "../changedFile";
import { countByPath, orderComments } from "./orderComments";
import type { LineComment } from "./types";

const file = (path: string): ChangedFile => ({
  path,
  previousPath: null,
  status: "modified",
  additions: 2,
  deletions: 0,
  patch: "@@ -0,0 +1,2 @@\n+one\n+two",
});
const comment = (path: string, line: number): LineComment => ({
  author: "kim",
  avatarUrl: null,
  body: `${path}:${line}`,
  createdAt: "",
  path,
  side: "new",
  line,
  position: null,
  thread: null,
});

describe("orderComments", () => {
  const comments = [
    comment("gone.ts", 1),
    comment("b.ts", 2),
    comment("a.ts", 1),
    comment("b.ts", 1),
  ];

  it("follows the file order, then the lines", () => {
    const found = orderComments([file("b.ts"), file("a.ts")], [1, 0], comments);
    expect(found.map((item) => item.comment.body)).toEqual([
      "a.ts:1",
      "b.ts:1",
      "b.ts:2",
      "gone.ts:1",
    ]);
    expect(found[3].fileIndex).toBeUndefined();
  });

  it("counts comments per file", () => {
    expect(countByPath(comments).get("b.ts")).toBe(2);
  });
});
