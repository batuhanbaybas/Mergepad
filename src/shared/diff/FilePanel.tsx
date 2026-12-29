import { Input } from "@/components/ui/atoms/input";
import type { ChangedFile } from "./changedFile";
import type { TreeNode } from "./buildTree";
import { FileTree } from "./FileTree";

interface Props {
  nodes: TreeNode[];
  files: ChangedFile[];
  selected: number;
  onSelect: (index: number) => void;
  filter: string;
  onFilter: (value: string) => void;
  className: string;
}

export function FilePanel({ filter, onFilter, className, ...tree }: Props) {
  const total = (key: "additions" | "deletions") =>
    tree.files.reduce((sum, file) => sum + file[key], 0);

  return (
    <div className={`flex max-h-40 min-h-0 flex-col border-b ${className}`}>
      <div className="flex flex-col gap-1.5 border-b p-2">
        <Input
          type="search"
          aria-label="Filter files"
          placeholder="Filter files…"
          className="h-8 text-xs"
          value={filter}
          onChange={(event) => onFilter(event.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {tree.files.length} files · +{total("additions")} −{total("deletions")}
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-auto py-1">
        {tree.nodes.length === 0 && (
          <p className="px-3 py-2 text-xs text-muted-foreground">No match.</p>
        )}
        <FileTree {...tree} />
      </div>
    </div>
  );
}
