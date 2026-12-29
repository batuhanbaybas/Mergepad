import type { ChangedFile } from "../changedFile";
import { parsePatch } from "../parsePatch";
import { isOnLine } from "./anchor";
import type { LineComment } from "./types";

export interface PlacedComment {
  comment: LineComment;
  /** Missing when the file is not part of this diff. */
  fileIndex?: number;
  /** Missing when its line is not in the diff; shown above the file. */
  position?: number;
}

/** Reading order: files as the tree lists them, then from top to bottom. */
export function orderComments(
  files: ChangedFile[],
  order: number[],
  comments: LineComment[],
): PlacedComment[] {
  const placed = order.flatMap((fileIndex) => {
    const file = files[fileIndex];
    const own = comments.filter((c) => c.path === file.path);
    if (own.length === 0) return [];
    const lines = parsePatch(file.patch ?? "").flatMap((h) => h.lines);
    return own
      .map((comment) => ({
        comment,
        fileIndex,
        position: lines.find((l) => isOnLine(comment, l))?.position,
      }))
      .sort((a, b) => (a.position ?? -1) - (b.position ?? -1));
  });
  const paths = new Set(files.map((file) => file.path));
  const outside = comments.filter((c) => !paths.has(c.path));
  return [...placed, ...outside.map((comment) => ({ comment }))];
}

export function countByPath(comments: LineComment[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { path } of comments) counts.set(path, (counts.get(path) ?? 0) + 1);
  return counts;
}

/**
 * The same comment across reloads. Its thread is left out on purpose:
 * resolving it must not lose the reader's place.
 */
export function sameComment(a?: LineComment, b?: LineComment): boolean {
  if (!a || !b) return false;
  const keys = ["author", "createdAt", "path", "line", "position", "body"] as const;
  return a.side === b.side && keys.every((key) => a[key] === b[key]);
}
