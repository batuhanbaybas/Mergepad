import { useState } from "react";
import { Button } from "@/components/ui/atoms/button";
import { errorKind, errorMessage } from "@/shared/errors/commandError";
import type { MergeMethod } from "./mergeService";

const methods: Record<MergeMethod, string> = {
  merge: "Create a merge commit",
  squash: "Squash and merge",
  rebase: "Rebase and merge",
};

interface Props {
  action: "merge" | "close";
  provider: "github" | "gitlab" | "gitlabServer";
  target: string;
  checksFailing: boolean;
  onConfirm: (method: MergeMethod) => Promise<void>;
  onCancel: () => void;
}

export function MergeConfirm(props: Props) {
  const { action, provider, target, checksFailing } = props;
  const [method, setMethod] = useState<MergeMethod>("merge");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const merging = action === "merge";
  // GitLab has no rebase as a way of merging.
  const offered = (Object.keys(methods) as MergeMethod[]).filter(
    (m) => provider === "github" || m !== "rebase",
  );

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await props.onConfirm(method);
    } catch (failure) {
      setError(failure);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 border-t px-3 py-2">
      <p className="text-sm">
        {merging ? (
          <>
            Merge into <strong className="break-all">{target}</strong>?
            {checksFailing && " Some checks are failing."}
          </>
        ) : (
          "Close this without merging? It can be reopened on the provider."
        )}
      </p>
      {error != null && (
        <p role="alert" className="text-sm text-destructive">
          {errorKind(error) === "rejected"
            ? "The provider refused. Refresh and check the status above."
            : errorMessage(error)}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {merging && (
          <select
            aria-label="Merge method"
            className="mr-auto h-8 rounded-md border bg-background px-2 text-sm"
            value={method}
            disabled={busy}
            onChange={(e) => setMethod(e.target.value as MergeMethod)}
          >
            {offered.map((value) => (
              <option key={value} value={value}>
                {methods[value]}
              </option>
            ))}
          </select>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={props.onCancel}
        >
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          variant={merging ? "default" : "destructive"}
          disabled={busy}
          onClick={() => void confirm()}
        >
          {merging ? "Confirm merge" : "Confirm close"}
        </Button>
      </div>
    </div>
  );
}
