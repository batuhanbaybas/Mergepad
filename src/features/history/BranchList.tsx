import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card } from "@/components/ui/atoms/card";
import { BranchRow } from "./BranchRow";
import { HistoryList } from "./HistoryList";
import {
  deleteBranch,
  listBranches,
  type BranchInfo,
  type HistoryTarget,
} from "./historyService";

interface Props {
  queryKey: readonly string[];
  repository: HistoryTarget;
  onOpen: (name: string) => void;
}

export function BranchList({ queryKey, repository, onOpen }: Props) {
  const client = useQueryClient();
  const [deleted, setDeleted] = useState<BranchInfo | null>(null);

  async function remove(branch: BranchInfo) {
    await deleteBranch(repository, branch);
    setDeleted(branch);
    await client.invalidateQueries({ queryKey });
  }

  return (
    <div className="flex flex-col gap-3">
      {deleted && (
        <Card role="status" className="gap-1 px-4 py-3 text-sm">
          <span>
            Deleted <strong className="break-all">{deleted.name}</strong>.
          </span>
          <span className="text-xs text-muted-foreground">
            To bring it back:{" "}
            <code className="break-all select-all">
              git push origin {deleted.sha}:refs/heads/{deleted.name}
            </code>
          </span>
        </Card>
      )}
      <HistoryList
        queryKey={queryKey}
        note="All branches · protected and default ones cannot be deleted"
        load={() => listBranches(repository)}
        onSelect={() => {}}
        renderRow={({ branch }) =>
          branch && (
            <BranchRow
              key={branch.name}
              branch={branch}
              onOpen={() => onOpen(branch.name)}
              onDelete={() => remove(branch)}
            />
          )
        }
      />
    </div>
  );
}
