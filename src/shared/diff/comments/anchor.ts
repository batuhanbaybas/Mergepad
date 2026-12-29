import type { ChangedFile } from "../changedFile";
import type { DiffLine, Hunk } from "../parsePatch";
import type { LineAnchor, LineComment } from "./types";

export function anchorFor(file: ChangedFile, line: DiffLine): LineAnchor {
  return {
    path: file.path,
    oldPath: file.previousPath ?? file.path,
    oldLine: line.oldNumber ?? null,
    newLine: line.newNumber ?? null,
    position: line.position,
  };
}

export function isOnLine(comment: LineComment, line: DiffLine): boolean {
  if (comment.line !== null) {
    const number = comment.side === "old" ? line.oldNumber : line.newNumber;
    return comment.line === number;
  }
  return comment.position === line.position;
}

/** Comments whose line is not in this diff, e.g. after new commits. */
export function unplaced(comments: LineComment[], hunks: Hunk[]) {
  const lines = hunks.flatMap((hunk) => hunk.lines);
  return comments.filter((c) => !lines.some((line) => isOnLine(c, line)));
}
