import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { errorMessage } from "@/shared/errors/commandError";
import { Avatar } from "@/shared/comments/Avatar";
import type { Account, Provider } from "./authService";
import { ProviderMark } from "./ProviderMark";

interface Props {
  provider: Provider;
  title: string;
  /** Absent while loading, or when it cannot be fetched. */
  account?: Account;
  pending: boolean;
  error: unknown;
  onSignOut: () => void;
}

/** Signing out drops selections, so it asks once before doing it. */
export function SignOutBar({ provider, title, account, pending, error, onSignOut }: Props) {
  const [confirming, setConfirming] = useState(false);

  return (
    <Card className="gap-2 px-4 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <ProviderMark provider={provider} />
        <div className="min-w-32 flex-1">
          <h2 className="truncate text-sm font-semibold" title={title}>
            {title}
          </h2>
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
      {account && (
        <div className="flex items-center gap-2 border-t pt-3">
          <Avatar name={account.username} url={account.avatarUrl} />
          <span className="min-w-0">
            <span className="block text-sm font-medium break-words">
              {account.name ?? account.username}
            </span>
            <span className="block text-xs break-all text-muted-foreground">
              @{account.username}
            </span>
          </span>
        </div>
      )}
      {error != null && (
        <p role="alert" className="text-xs text-destructive">
          {errorMessage(error)}
        </p>
      )}
    </Card>
  );
}
