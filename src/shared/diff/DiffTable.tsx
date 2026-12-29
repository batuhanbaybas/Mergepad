import { useMemo } from "react";
import { CodeCell, LineNumber } from "./CodeCells";
import { highlightHunk, languageOf } from "./highlight";
import { parsePatch, splitRows } from "./parsePatch";

export type ViewMode = "unified" | "split";

interface Props {
  path: string;
  patch: string;
  mode: ViewMode;
}

export function DiffTable({ path, patch, mode }: Props) {
  const hunks = useMemo(() => {
    const language = languageOf(path);
    return parsePatch(patch).map((hunk) => ({
      ...hunk,
      tokens: highlightHunk(hunk.lines, language),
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
                  <CodeCell line={left} tokens={left && hunk.tokens.get(left)} wrap />
                  <LineNumber value={right?.newNumber} line={right} />
                  <CodeCell line={right} tokens={right && hunk.tokens.get(right)} wrap />
                </tr>
              ))
            : hunk.lines.map((line, index) => (
                <tr key={index}>
                  <LineNumber value={line.oldNumber} line={line} />
                  <LineNumber value={line.newNumber} line={line} />
                  <CodeCell line={line} tokens={hunk.tokens.get(line)} />
                </tr>
              ))}
        </tbody>
      ))}
    </table>
  );
}
