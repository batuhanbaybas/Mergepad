import type { BranchInfo } from "./historyService";

export function RestoreHint({ branch }: { branch: BranchInfo }) {
  return (
    <div className="flex flex-col gap-1">
      <span>
        Deleted <strong className="break-all">{branch.name}</strong>.
      </span>
      <span className="text-xs text-muted-foreground">
        To bring it back:{" "}
        <code className="break-all select-all">
          git push origin {branch.sha}:refs/heads/{branch.name}
        </code>
      </span>
    </div>
  );
}
