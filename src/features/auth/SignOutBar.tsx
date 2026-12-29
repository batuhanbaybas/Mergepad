import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { errorMessage } from "@/shared/errors/commandError";

interface Props {
  title: string;
  pending: boolean;
  error: unknown;
  onSignOut: () => void;
}

/** Signing out drops selections, so it asks once before doing it. */
export function SignOutBar({ title, pending, error, onSignOut }: Props) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex flex-col gap-1 text-sm">
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <CircleCheck className="size-4" />
          {confirming
            ? "This clears your selections for this account."
            : `Connected to ${title}`}
        </span>
        {confirming ? (
          <span className="flex gap-1">
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={onSignOut}>
              Confirm sign out
            </Button>
          </span>
        ) : (
          <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(true)}>
            Sign out
          </Button>
        )}
      </div>
      {error != null && (
        <p role="alert" className="text-xs text-destructive">
          {errorMessage(error)}
        </p>
      )}
    </div>
  );
}
