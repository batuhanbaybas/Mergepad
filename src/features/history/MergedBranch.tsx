import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/atoms/button";
import { errorMessage } from "@/shared/errors/commandError";
import { RestoreHint } from "./RestoreHint";
import {
  deleteBranch,
  getBranch,
  type BranchInfo,
  type HistoryTarget,
} from "./historyService";

interface Props {
  repository: HistoryTarget;
  name: string;
  /** The revision that was merged. */
  head: string;
  service?: {
    get: typeof getBranch;
    remove: typeof deleteBranch;
  };
}

const provider = { get: getBranch, remove: deleteBranch };

/** Offers to delete the branch that was just merged, when that is safe. */
export function MergedBranch(props: Props) {
  const { repository, name, head, service = provider } = props;
  const { provider: kind, id } = repository;
  const queryKey = ["history", kind, id, "branch", name];
  const client = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: () => service.get(repository, name),
  });
  const [deleted, setDeleted] = useState<BranchInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const branch = query.data;

  async function remove(target: BranchInfo) {
    setBusy(true);
    setError(null);
    try {
      await service.remove(repository, target);
      setDeleted(target);
      await client.invalidateQueries({ queryKey: ["history", kind, id] });
    } catch (failure) {
      setError(failure);
    }
    setBusy(false);
  }

  if (deleted) return <RestoreHint branch={deleted} />;
  if (query.error) {
    return <p className="text-destructive">{errorMessage(query.error)}</p>;
  }
  // Gone already, from a fork, or holding newer work: nothing to offer.
  if (!branch || branch.sha !== head || branch.isDefault) return null;
  if (branch.isProtected) {
    return (
      <p className="text-muted-foreground">
        <strong className="break-all">{name}</strong> is protected and stays.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={busy}
        onClick={() => void remove(branch)}
      >
        <Trash2 />
        {busy ? "Deleting…" : `Delete branch ${name}`}
      </Button>
      {error != null && (
        <p role="alert" className="text-destructive">
          {errorMessage(error)}
        </p>
      )}
    </div>
  );
}
