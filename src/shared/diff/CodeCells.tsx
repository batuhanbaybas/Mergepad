import { Plus } from "lucide-react";
import type { Token } from "./highlight";
import { markRange } from "./markRange";
import type { DiffLine } from "./parsePatch";
import type { Range } from "./wordDiff";

export const background = (line?: DiffLine) => {
  if (!line) return "bg-muted/40";
  if (line.kind === "added") return "bg-diff-added";
  return line.kind === "removed" ? "bg-diff-removed" : "";
};

const strong = {
  added: "bg-diff-added-strong",
  removed: "bg-diff-removed-strong",
  context: "",
};

export function LineNumber(props: { value?: number; line?: DiffLine }) {
  return (
    <td
      className={`w-12 border-r px-2 text-right align-top text-muted-foreground select-none ${background(props.line)}`}
    >
      {props.value}
    </td>
  );
}

interface CodeProps {
  line?: DiffLine;
  tokens?: Token[];
  wrap?: boolean;
  changed?: Range;
  /** Offers commenting on this line. */
  onComment?: () => void;
}

export function CodeCell({ line, tokens, wrap, changed, onComment }: CodeProps) {
  const sign = { added: "+", removed: "-", context: " " };
  return (
    <td
      className={`group/code relative pr-3 align-top ${wrap ? "whitespace-pre-wrap [overflow-wrap:anywhere]" : "whitespace-pre"} ${background(line)}`}
    >
      {line && (
        <>
          <span className="inline-block w-5 text-center text-muted-foreground select-none">
            {sign[line.kind]}
          </span>
          {onComment && (
            <button
              type="button"
              aria-label={`Comment on line ${line.newNumber ?? line.oldNumber}`}
              title="Comment on this line"
              className="absolute top-0 left-0 flex size-5 cursor-pointer items-center justify-center rounded bg-primary text-primary-foreground opacity-0 group-hover/code:opacity-100 focus-visible:opacity-100"
              onClick={onComment}
            >
              <Plus className="size-3.5" />
            </button>
          )}
          {markRange(tokens ?? [], changed).map((token, index) => (
            <span
              key={index}
              className={`${token.className ?? ""} ${token.marked ? strong[line.kind] : ""}`}
            >
              {token.text}
            </span>
          ))}
        </>
      )}
    </td>
  );
}
