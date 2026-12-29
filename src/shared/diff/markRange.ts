import type { Token } from "./highlight";
import type { Range } from "./wordDiff";

export type MarkedToken = Token & { marked?: boolean };

/** Splits tokens at the edges of `range` and flags the ones inside it. */
export function markRange(tokens: Token[], range?: Range): MarkedToken[] {
  if (!range) return tokens;
  const [start, end] = range;
  let offset = 0;
  return tokens.flatMap(({ text, className }) => {
    const from = Math.min(Math.max(start - offset, 0), text.length);
    const to = Math.min(Math.max(end - offset, 0), text.length);
    offset += text.length;
    return [
      { text: text.slice(0, from), className },
      { text: text.slice(from, to), className, marked: true },
      { text: text.slice(to), className },
    ].filter((part) => part.text);
  });
}
