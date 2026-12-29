import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ChangedFile } from "./changedFile";
import type { TreeNode } from "./buildTree";

const marks = {
  added: { letter: "A", color: "text-green-600 dark:text-green-400" },
  removed: { letter: "D", color: "text-destructive" },
  renamed: { letter: "R", color: "text-blue-600 dark:text-blue-400" },
  modified: { letter: "M", color: "text-amber-600 dark:text-amber-400" },
};

interface Props {
  nodes: TreeNode[];
  files: ChangedFile[];
  selected: number;
  onSelect: (index: number) => void;
  depth?: number;
}

const row =
  "flex w-full items-center gap-1.5 py-1 pr-2 text-left font-mono text-xs hover:bg-accent";
const indent = (depth: number) => ({ paddingLeft: `${depth * 0.75 + 0.5}rem` });

export function FileTree(props: Props) {
  const { nodes, files, selected, onSelect, depth = 0 } = props;
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());

  function toggle(path: string) {
    const next = new Set(closed);
    if (!next.delete(path)) next.add(path);
    setClosed(next);
  }

  return (
    <ul>
      {nodes.map((node) => {
        if (node.type === "folder") {
          const open = !closed.has(node.path);
          const Chevron = open ? ChevronDown : ChevronRight;
          return (
            <li key={node.path}>
              <button
                type="button"
                aria-expanded={open}
                title={node.path}
                className={`${row} text-muted-foreground`}
                style={indent(depth)}
                onClick={() => toggle(node.path)}
              >
                <Chevron className="size-3.5 shrink-0" />
                <span className="truncate">{node.name}</span>
              </button>
              {open && <FileTree {...props} nodes={node.children} depth={depth + 1} />}
            </li>
          );
        }
        const file = files[node.index];
        const mark = marks[file.status];
        return (
          <li key={file.path}>
            <button
              type="button"
              title={file.path}
              aria-current={node.index === selected}
              className={`${row} aria-[current=true]:bg-accent`}
              style={indent(depth)}
              onClick={() => onSelect(node.index)}
            >
              <span className={`w-3.5 shrink-0 text-center font-semibold ${mark.color}`} aria-label={file.status}>
                {mark.letter}
              </span>
              <span className="min-w-0 flex-1 truncate">{node.name}</span>
              <span className="shrink-0 text-[10px]">
                <span className="text-green-600 dark:text-green-400">+{file.additions}</span>{" "}
                <span className="text-destructive">−{file.deletions}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
