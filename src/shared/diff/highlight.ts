import { common, createLowlight } from "lowlight";
import type { DiffLine } from "./parsePatch";

const lowlight = createLowlight(common);

export interface Token {
  text: string;
  className?: string;
}

/** Larger hunks stay plain, so that opening a file never freezes the app. */
const HIGHLIGHT_LIMIT = 100_000;

export function languageOf(path: string): string | undefined {
  const extension = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  const aliases: Record<string, string> = {
    tsx: "typescript",
    jsx: "javascript",
    mdc: "markdown",
    toml: "ini",
    vue: "xml",
  };
  const name = aliases[extension] ?? extension;
  return lowlight.registered(name) ? name : undefined;
}

type Node = ReturnType<typeof lowlight.highlight>["children"][number];

/** Colored tokens for each line of `code`. */
export function highlightLines(code: string, language?: string): Token[][] {
  if (!language || code.length > HIGHLIGHT_LIMIT) {
    return code.split("\n").map((text) => [{ text }]);
  }
  const lines: Token[][] = [[]];
  const walk = (node: Node, className?: string) => {
    if (node.type === "text") {
      node.value.split("\n").forEach((text, index) => {
        if (index > 0) lines.push([]);
        if (text) lines[lines.length - 1].push({ text, className });
      });
    } else if (node.type === "element") {
      const own = node.properties.className;
      const next = Array.isArray(own) ? own.join(" ") : className;
      node.children.forEach((child) => walk(child, next));
    }
  };
  lowlight.highlight(language, code).children.forEach((node) => walk(node));
  return lines;
}

/**
 * Highlights the old and new side separately: each is real source code, so a
 * comment spanning several lines keeps its color.
 */
export function highlightHunk(lines: DiffLine[], language?: string) {
  const result = new Map<DiffLine, Token[]>();
  for (const skipped of ["added", "removed"] as const) {
    const side = lines.filter((line) => line.kind !== skipped);
    const code = side.map((line) => line.text).join("\n");
    highlightLines(code, language).forEach((tokens, index) => {
      if (side[index]) result.set(side[index], tokens);
    });
  }
  return result;
}
