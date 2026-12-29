import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card } from "@/components/ui/atoms/card";
import { BranchRow } from "./BranchRow";
import { HistoryList } from "./HistoryList";
import { RestoreHint } from "./RestoreHint";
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
  page: number;
  onPage: (page: number) => void;
}

export function BranchList({ queryKey, repository, onOpen, page, onPage }: Props) {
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
          <RestoreHint branch={deleted} />
        </Card>
      )}
      <HistoryList
        queryKey={queryKey}
        note="Protected and default branches cannot be deleted"
        load={(page) => listBranches(repository, page)}
        page={page}
        onPage={onPage}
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
