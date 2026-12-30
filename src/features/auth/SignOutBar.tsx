import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { errorMessage } from "@/shared/errors/commandError";
import type { Provider } from "./authService";
import { ProviderMark } from "./ProviderMark";

interface Props {
  provider: Provider;
  title: string;
  pending: boolean;
  error: unknown;
  onSignOut: () => void;
}

/** Signing out drops selections, so it asks once before doing it. */
export function SignOutBar({ provider, title, pending, error, onSignOut }: Props) {
  const [confirming, setConfirming] = useState(false);

  return (
    <Card className="gap-2 px-4 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <ProviderMark provider={provider} />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">{title}</h2>
          {confirming ? (
            <p className="text-xs text-muted-foreground">
              This clears your selections for this account.
            </p>
          ) : (
            <p className="flex items-center gap-1.5 text-xs text-emerald-400">
              <CircleCheck className="size-3.5" />
              Connected
            </p>
          )}
        </div>
        {confirming ? (
          <span className="flex gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirming(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={pending}
              onClick={onSignOut}
            >
              Confirm sign out
            </Button>
          </span>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirming(true)}
          >
            Sign out
          </Button>
        )}
      </div>
      {error != null && (
        <p role="alert" className="text-xs text-destructive">
          {errorMessage(error)}
        </p>
      )}
    </Card>
  );
}
