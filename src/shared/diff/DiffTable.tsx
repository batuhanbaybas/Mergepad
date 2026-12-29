import { Fragment, useMemo } from "react";
import type { ChangedFile } from "./changedFile";
import { CodeCell, LineNumber } from "./CodeCells";
import { unplaced } from "./comments/anchor";
import { CommentThread, groupThreads } from "./comments/CommentThread";
import { draftKey, LineThread } from "./comments/LineThread";
import type { LineReview } from "./comments/types";
import type { Focus } from "./comments/useCommentNav";
import { highlightHunk, languageOf } from "./highlight";
import { parsePatch, splitRows, type DiffLine } from "./parsePatch";
import { changedWords } from "./wordDiff";

export type ViewMode = "unified" | "split";

interface Props {
  file: ChangedFile;
  patch: string;
  mode: ViewMode;
  /** Unified only; side by side always wraps. */
  wrap: boolean;
  review?: LineReview;
  focus?: Focus | null;
}

export function DiffTable({ file, patch, mode, wrap, review, focus }: Props) {
  const hunks = useMemo(() => {
    const language = languageOf(file.path);
    return parsePatch(patch).map((hunk) => ({
      ...hunk,
      tokens: highlightHunk(hunk.lines, language),
      changed: changedWords(hunk.lines),
    }));
  }, [file.path, patch]);
  const split = mode === "split";
  const columns = split ? 4 : 3;
  const own = review?.comments.filter((c) => c.path === file.path) ?? [];
  const elsewhere = unplaced(own, hunks);

  const comment = (line?: DiffLine) =>
    review &&
    line &&
    (() => {
      const key = draftKey(file, line);
      review.setDraft(key, review.drafts.get(key) ?? "");
    });
  const thread = (...lines: (DiffLine | undefined)[]) =>
    review && (
      <LineThread
        file={file}
        lines={lines}
        review={review}
        columns={columns}
        focus={focus}
      />
    );

  return (
    <table
      data-mode={mode}
      className={`w-full border-collapse font-mono text-xs leading-5 ${split ? "table-fixed" : ""}`}
    >
      <colgroup>
        <col className="w-12" />
        {split ? <col /> : <col className="w-12" />}
        {split && <col className="w-12" />}
        <col />
      </colgroup>
      {review && elsewhere.length > 0 && (
        <tbody>
          <tr>
            <td colSpan={columns} className="border-b p-3">
              <div className="flex max-w-3xl flex-col gap-2 font-sans">
                <p className="text-muted-foreground">
                  Comments on lines that are not in this diff
                </p>
                {groupThreads(elsewhere).map((group, index) => (
                  <CommentThread
                    key={group[0].thread?.root ?? index}
                    comments={group}
                    review={review}
                    focus={focus}
                  />
                ))}
              </div>
            </td>
          </tr>
        </tbody>
      )}
      {hunks.map((hunk, hunkIndex) => {
        const cell = (line?: DiffLine) => ({
          line,
          tokens: line && hunk.tokens.get(line),
          changed: line && hunk.changed.get(line),
          onComment: comment(line),
        });
        return (
          <tbody key={hunkIndex}>
            {hunk.header && (
              <tr>
                <td
                  colSpan={columns}
                  className="bg-muted px-3 py-1 text-muted-foreground"
                >
                  {hunk.header}
                </td>
              </tr>
            )}
            {split
              ? splitRows(hunk.lines).map(([left, right], index) => (
                  <Fragment key={index}>
                    <tr>
                      <LineNumber value={left?.oldNumber} line={left} />
                      <CodeCell {...cell(left)} wrap />
                      <LineNumber value={right?.newNumber} line={right} />
                      <CodeCell {...cell(right)} wrap />
                    </tr>
                    {thread(left, right)}
                  </Fragment>
                ))
              : hunk.lines.map((line, index) => (
                  <Fragment key={index}>
                    <tr>
                      <LineNumber value={line.oldNumber} line={line} />
                      <LineNumber value={line.newNumber} line={line} />
                      <CodeCell {...cell(line)} wrap={wrap} />
                    </tr>
                    {thread(line)}
                  </Fragment>
                ))}
          </tbody>
        );
      })}
    </table>
  );
}
