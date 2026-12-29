import { useState } from "react";
import { Button } from "@/components/ui/atoms/button";
import { Input } from "@/components/ui/atoms/input";
import type { TreeNode } from "./buildTree";
import type { ChangedFile } from "./changedFile";
import { CommentList } from "./comments/CommentList";
import type { PlacedComment } from "./comments/orderComments";
import { FileTree } from "./FileTree";

interface Props {
  nodes: TreeNode[];
  files: ChangedFile[];
  selected: number;
  onSelect: (index: number) => void;
  counts: ReadonlyMap<string, number>;
  comments: PlacedComment[];
  currentComment: number;
  onJump: (index: number) => void;
  filter: string;
  onFilter: (value: string) => void;
  className: string;
}

export function FilePanel(props: Props) {
  const { filter, onFilter, className, comments, ...rest } = props;
  const { currentComment, onJump, ...tree } = rest;
  const [view, setView] = useState<"files" | "comments">("files");
  const total = (key: "additions" | "deletions") =>
    tree.files.reduce((sum, file) => sum + file[key], 0);
  const tabs = [
    { id: "files", label: `Files (${tree.files.length})` },
    { id: "comments", label: `Comments (${comments.length})` },
  ] as const;

  return (
    <div className={`flex max-h-40 min-h-0 flex-col border-b ${className}`}>
      <div className="flex flex-col gap-1.5 border-b p-2">
        <div className="grid grid-cols-2 gap-1">
          {tabs.map(({ id, label }) => (
            <Button key={id} type="button" size="sm" variant={view === id ? "secondary" : "ghost"} aria-pressed={view === id} onClick={() => setView(id)}>
              {label}
            </Button>
          ))}
        </div>
        {view === "files" && (
          <>
            <Input
              type="search"
              aria-label="Filter files"
              placeholder="Filter files…"
              className="h-8 text-xs"
              value={filter}
              onChange={(event) => onFilter(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              +{total("additions")} −{total("deletions")}
            </p>
          </>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-auto py-1">
        {view === "comments" ? (
          <CommentList items={comments} current={currentComment} onJump={onJump} />
        ) : (
          <>
            {tree.nodes.length === 0 && (
              <p className="px-3 py-2 text-xs text-muted-foreground">No match.</p>
            )}
            <FileTree {...tree} />
          </>
        )}
      </div>
    </div>
  );
}
