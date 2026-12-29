import { useMemo } from "react";
import { CodeCell, LineNumber } from "./CodeCells";
import { highlightHunk, languageOf } from "./highlight";
import { parsePatch, splitRows } from "./parsePatch";
import { changedWords } from "./wordDiff";

export type ViewMode = "unified" | "split";

interface Props {
  path: string;
  patch: string;
  mode: ViewMode;
  /** Unified only; side by side always wraps. */
  wrap: boolean;
}

export function DiffTable({ path, patch, mode, wrap }: Props) {
  const hunks = useMemo(() => {
    const language = languageOf(path);
    return parsePatch(patch).map((hunk) => ({
      ...hunk,
      tokens: highlightHunk(hunk.lines, language),
      changed: changedWords(hunk.lines),
    }));
  }, [path, patch]);
  const split = mode === "split";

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
      {hunks.map((hunk, hunkIndex) => (
        <tbody key={hunkIndex}>
          {hunk.header && (
            <tr>
              <td
                colSpan={split ? 4 : 3}
                className="bg-muted px-3 py-1 text-muted-foreground"
              >
                {hunk.header}
              </td>
            </tr>
          )}
          {split
            ? splitRows(hunk.lines).map(([left, right], index) => (
                <tr key={index}>
                  <LineNumber value={left?.oldNumber} line={left} />
                  <CodeCell line={left} tokens={left && hunk.tokens.get(left)} changed={left && hunk.changed.get(left)} wrap />
                  <LineNumber value={right?.newNumber} line={right} />
                  <CodeCell line={right} tokens={right && hunk.tokens.get(right)} changed={right && hunk.changed.get(right)} wrap />
                </tr>
              ))
            : hunk.lines.map((line, index) => (
                <tr key={index}>
                  <LineNumber value={line.oldNumber} line={line} />
                  <LineNumber value={line.newNumber} line={line} />
                  <CodeCell line={line} tokens={hunk.tokens.get(line)} changed={hunk.changed.get(line)} wrap={wrap} />
                </tr>
              ))}
        </tbody>
      ))}
    </table>
  );
}
