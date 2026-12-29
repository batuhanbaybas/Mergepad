import { useState } from "react";
import { GitBranch, Lock, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/atoms/badge";
import { Button } from "@/components/ui/atoms/button";
import { errorMessage } from "@/shared/errors/commandError";
import type { BranchInfo } from "./historyService";

interface Props {
  branch: BranchInfo;
  onOpen: () => void;
  onDelete: () => Promise<void>;
}

export function BranchRow({ branch, onOpen, onDelete }: Props) {
  const { name, isProtected, isDefault } = branch;
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const locked = isProtected || isDefault;
  const Icon = isProtected ? Lock : GitBranch;

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await onDelete();
    } catch (failure) {
      setError(failure);
      setBusy(false);
    }
  }

  return (
    <li>
      <div className="flex items-center gap-2 pr-2">
        <button
          type="button"
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-4 py-3 text-left hover:bg-accent"
          onClick={onOpen}
        >
          <Icon
            aria-hidden
            className={`size-4 shrink-0 ${isProtected ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}
          />
          <span className="text-sm font-medium break-all">{name}</span>
          {isDefault && <Badge variant="secondary">Default</Badge>}
          {isProtected && <Badge variant="outline">Protected</Badge>}
        </button>
        {!confirming && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={locked}
            aria-label={`Delete branch ${name}`}
            title={
              isProtected
                ? "Protected branches cannot be deleted"
                : isDefault
                  ? "The default branch cannot be deleted"
                  : "Delete branch"
            }
            onClick={() => setConfirming(true)}
          >
            <Trash2 />
          </Button>
        )}
      </div>
      {confirming && (
        <div className="flex flex-col gap-2 border-t bg-destructive/10 px-4 py-3">
          <p className="text-sm">
            Delete <strong className="break-all">{name}</strong> on the server?
            Open pull requests from it will be closed or can no longer be
            merged.
          </p>
          {error != null && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(error)}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                setConfirming(false);
                setError(null);
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? "Deleting…" : "Delete branch"}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
