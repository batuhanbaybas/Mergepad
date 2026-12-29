import type { Token } from "./highlight";
import type { DiffLine } from "./parsePatch";

export const background = (line?: DiffLine) => {
  if (!line) return "bg-muted/40";
  if (line.kind === "added") return "bg-diff-added";
  return line.kind === "removed" ? "bg-diff-removed" : "";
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
}

export function CodeCell({ line, tokens, wrap }: CodeProps) {
  const sign = { added: "+", removed: "-", context: " " };
  return (
    <td
      className={`pr-3 align-top ${wrap ? "whitespace-pre-wrap [overflow-wrap:anywhere]" : "whitespace-pre"} ${background(line)}`}
    >
      {line && (
        <>
          <span className="inline-block w-5 text-center text-muted-foreground select-none">
            {sign[line.kind]}
          </span>
          {tokens?.map((token, index) => (
            <span key={index} className={token.className}>
              {token.text}
            </span>
          ))}
        </>
      )}
    </td>
  );
}
