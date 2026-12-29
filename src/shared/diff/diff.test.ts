import { describe, expect, it } from "vitest";
import { highlightLines, languageOf } from "./highlight";
import { parsePatch, splitRows } from "./parsePatch";

const patch = "@@ -10,3 +10,3 @@\n same\n-old\n+new\n+extra\n\\ No newline";

describe("parsePatch", () => {
  it("numbers both sides", () => {
    const [hunk] = parsePatch(patch);
    expect(hunk.lines.map((l) => [l.oldNumber, l.newNumber])).toEqual([
      [10, 10],
      [11, undefined],
      [undefined, 11],
      [undefined, 12],
    ]);
  });

  it("pairs removals with additions side by side", () => {
    const rows = splitRows(parsePatch(patch)[0].lines);
    expect(rows.map(([l, r]) => [l?.text, r?.text])).toEqual([
      ["same", "same"],
      ["old", "new"],
      [undefined, "extra"],
    ]);
  });
});

describe("highlight", () => {
  it("keeps the color of a comment across lines", () => {
    const lines = highlightLines("/* a\nb */", languageOf("x.ts"));
    expect(lines[1][0].className).toBe("hljs-comment");
  });

  it("leaves unknown files plain", () => {
    expect(languageOf("LICENSE")).toBeUndefined();
  });
});
