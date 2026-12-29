import { CheckCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { errorMessage } from "@/shared/errors/commandError";
import { timeAgo } from "@/shared/format/timeAgo";
import type { InboxService } from "./inboxService";
import { kinds, type Entry } from "./types";
import { useInbox } from "./useInbox";

interface Props {
  onOpen: (entry: Entry) => void;
  onSettings: () => void;
  service?: InboxService;
}

const ago = (seconds: number) => timeAgo(new Date(seconds * 1000).toISOString());

export function InboxView({ onOpen, onSettings, service }: Props) {
  const { query, unread, markRead, check } = useInbox(service);

  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  const watches = query.data?.watches ?? [];
  const entries = query.data?.entries ?? [];
  const checked = watches.flatMap((w) => w.checkedAt ?? []);
  const failure = query.error ?? markRead.error ?? check.error;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span className="mr-auto">
          {unread} unread
          {checked.length > 0 && ` · checked ${ago(Math.min(...checked))}`}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={check.isPending || watches.length === 0}
          onClick={() => check.mutate()}
        >
          <RefreshCw className={check.isPending ? "animate-spin" : ""} />
          Check now
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={unread === 0}
          onClick={() => markRead.mutate(null)}
        >
          <CheckCheck />
          Mark all read
        </Button>
      </div>
      {failure != null && (
        <Card role="alert" className="px-4 text-sm text-destructive">
          {errorMessage(failure)}
        </Card>
      )}
      {watches
        .filter((w) => w.error)
        .map((w) => (
          <Card key={w.repository.url} role="alert" className="px-4 py-3 text-sm">
            <span>
              <strong>{w.repository.fullName}</strong>: {w.error}
            </span>
          </Card>
        ))}
      {query.data && watches.length === 0 && (
        <Card className="items-center gap-2 px-4 text-sm">
          Choose which repositories to be notified about.
          <Button type="button" size="sm" onClick={onSettings}>
            Open settings
          </Button>
        </Card>
      )}
      {watches.length > 0 && entries.length === 0 && (
        <Card className="items-center text-sm text-muted-foreground">
          Nothing new. The app checks by itself while it is open, and when you return to it.
        </Card>
      )}
      {entries.length > 0 && (
        <Card className="overflow-hidden py-0">
          <ul className="divide-y">
            {entries.map((entry) => {
              const { id, activity, repository, read } = entry;
              return (
                <li key={id}>
                  <button
                    type="button"
                    className="flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left hover:bg-accent"
                    onClick={() => {
                      if (!read) markRead.mutate([id]);
                      onOpen(entry);
                    }}
                  >
                    <span
                      aria-label={read ? "Read" : "Unread"}
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${read ? "" : "bg-blue-500"}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-sm break-words ${read ? "text-muted-foreground" : "font-semibold"}`}
                      >
                        {activity.branch
                          ? `Push to ${activity.branch} · ${activity.title}`
                          : `${kinds[activity.kind]} · #${activity.number} ${activity.title}`}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {repository.fullName}
                        {activity.actor && ` · ${activity.actor}`}
                        {` · ${ago(activity.at)}`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
