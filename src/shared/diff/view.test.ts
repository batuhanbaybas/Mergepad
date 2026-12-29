import { describe, expect, it } from "vitest";
import type { ChangedFile } from "./changedFile";
import { buildTree, treeOrder } from "./buildTree";
import { parsePatch } from "./parsePatch";
import { changedWords } from "./wordDiff";

const file = (path: string): ChangedFile => ({
  path,
  previousPath: null,
  status: "modified",
  additions: 0,
  deletions: 0,
  patch: null,
});

describe("buildTree", () => {
  it("merges single-child folders and lists folders first", () => {
    const tree = buildTree(["z.md", "src/app/b.ts", "src/app/a.ts"].map(file));
    expect(tree.map((node) => node.name)).toEqual(["src/app", "z.md"]);
    expect(treeOrder(tree)).toEqual([2, 1, 0]);
  });

  it("keeps pointing into the full list when filtered", () => {
    const tree = buildTree(["a.md", "B.ts"].map(file), "b.");
    expect(treeOrder(tree)).toEqual([1]);
  });
});

describe("changedWords", () => {
  const marked = (patch: string) => {
    const lines = parsePatch(patch)[0].lines;
    const ranges = changedWords(lines);
    return lines.map((line) => {
      const range = ranges.get(line);
      return range && line.text.slice(...range);
    });
  };

  it("marks only the words that differ", () => {
    expect(marked("@@ -1 +1 @@\n-let a = oldName();\n+let a = newName();")).toEqual(
      ["oldName", "newName"],
    );
  });

  it("leaves rewritten lines alone", () => {
    expect(marked("@@ -1 +1 @@\n-abc\n+xyz")).toEqual([undefined, undefined]);
  });
});
