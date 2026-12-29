import { splitRows, type DiffLine } from "./parsePatch";

/** Character range of a line that differs from its counterpart. */
export type Range = [start: number, end: number];

const words = (text: string) => text.match(/\w+|\s+|[^\w\s]/g) ?? [];

function changedRanges(before: string, after: string): [Range, Range] | null {
  const a = words(before);
  const b = words(after);
  const limit = Math.min(a.length, b.length);
  let head = 0;
  while (head < limit && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < limit - head && a[a.length - 1 - tail] === b[b.length - 1 - tail])
    tail++;

  const size = (parts: string[]) => parts.join("").length;
  const start = size(a.slice(0, head));
  const end = size(a.slice(a.length - tail));
  // Lines with little in common were rewritten; marking all of it adds noise.
  const shared = before.slice(0, start) + before.slice(before.length - end);
  if (shared.trim().length < 3) return null;
  return [
    [start, before.length - end],
    [start, after.length - end],
  ];
}

export function changedWords(lines: DiffLine[]): Map<DiffLine, Range> {
  const result = new Map<DiffLine, Range>();
  for (const [left, right] of splitRows(lines)) {
    if (left?.kind !== "removed" || right?.kind !== "added") continue;
    const ranges = changedRanges(left.text, right.text);
    if (!ranges) continue;
    if (ranges[0][1] > ranges[0][0]) result.set(left, ranges[0]);
    if (ranges[1][1] > ranges[1][0]) result.set(right, ranges[1]);
  }
  return result;
}
