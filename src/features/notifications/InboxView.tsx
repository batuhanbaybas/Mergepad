import { BellOff, CheckCheck, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Checkbox } from "@/components/ui/atoms/checkbox";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { errorMessage } from "@/shared/errors/commandError";
import { timeAgo } from "@/shared/format/timeAgo";
import type { InboxService } from "./inboxService";
import { groupByRepository } from "./groupByRepository";
import { NotificationRow } from "./NotificationRow";
import { RepositoryFilter } from "./RepositoryFilter";
import { RepositoryGroup } from "./RepositoryGroup";
import type { Entry } from "./types";
import { useInbox } from "./useInbox";

interface Props {
  onOpen: (entry: Entry) => void;
  onSettings: () => void;
  service?: InboxService;
}

const ago = (seconds: number) => timeAgo(new Date(seconds * 1000).toISOString());

export function InboxView({ onOpen, onSettings, service }: Props) {
  const { query, unread, markRead, remove, check } = useInbox(service);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

  function select(id: string, on: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  const [only, setOnly] = useState<string | null>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);

  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  const watches = query.data?.watches ?? [];
  const everything = query.data?.entries ?? [];
  const groups = groupByRepository(everything);
  // A repository whose last entry was deleted no longer filters anything.
  const current = groups.some((g) => g.repository.url === only) ? only : null;
  const shown = current
    ? groups.filter((g) => g.repository.url === current)
    : groups;
  const visible = shown
    .map((g) => ({
      ...g,
      entries: unreadOnly ? g.entries.filter((e) => !e.read) : g.entries,
    }))
    .filter((g) => g.entries.length > 0);
  const entries = visible.flatMap((g) => g.entries);
  const checked = watches.flatMap((w) => w.checkedAt ?? []);
  // Only what is still listed counts as selected.
  const chosen = entries.filter((e) => selected.has(e.id)).map((e) => e.id);
  const all = entries.length > 0 && chosen.length === entries.length;
  const failure = query.error ?? markRead.error ?? remove.error ?? check.error;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {entries.length > 0 && (
          <Checkbox
            aria-label="Select all"
            className="ml-4"
            checked={all ? true : chosen.length > 0 ? "indeterminate" : false}
            onCheckedChange={() =>
              setSelected(new Set(all ? [] : entries.map((e) => e.id)))
            }
          />
        )}
        <div role="group" aria-label="Show" className="flex gap-1">
          <Button
            type="button"
            size="sm"
            variant={unreadOnly ? "ghost" : "secondary"}
            aria-pressed={!unreadOnly}
            onClick={() => setUnreadOnly(false)}
          >
            All
          </Button>
          <Button
            type="button"
            size="sm"
            variant={unreadOnly ? "secondary" : "ghost"}
            aria-pressed={unreadOnly}
            onClick={() => setUnreadOnly(true)}
          >
            Unread ({unread})
          </Button>
        </div>
        <span className="mr-auto">
          {chosen.length > 0 && `${chosen.length} selected`}
          {chosen.length === 0 &&
            checked.length > 0 &&
            `Checked ${ago(Math.min(...checked))}`}
        </span>
        {chosen.length > 0 && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(chosen, { onSuccess: () => setSelected(new Set()) })
            }
          >
            <Trash2 />
            Delete ({chosen.length})
          </Button>
        )}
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
          disabled={shown.every((g) => g.unread === 0)}
          onClick={() =>
            markRead.mutate(
              current
                ? entries.flatMap((e) => (e.read ? [] : [e.id]))
                : null,
            )
          }
        >
          <CheckCheck />
          Mark all read
        </Button>
      </div>
      {groups.length > 1 && (
        <RepositoryFilter groups={groups} current={current} onChange={setOnly} />
      )}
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
        <Card className="items-center gap-2 px-4 py-10 text-center">
          <BellOff className="size-8 text-muted-foreground" />
          <p className="text-sm font-medium">You're all caught up</p>
          <p className="text-sm text-muted-foreground">
            The app checks by itself while it is open, and when you return to
            it.
          </p>
        </Card>
      )}
      {visible.map((group) => (
        <RepositoryGroup
          key={group.repository.url}
          group={group}
          onMarkRead={() =>
            markRead.mutate(
              group.entries.flatMap((e) => (e.read ? [] : [e.id])),
            )
          }
        >
          {group.entries.map((entry) => (
            <NotificationRow
              key={entry.id}
              entry={entry}
              selected={selected.has(entry.id)}
              onSelect={(on) => select(entry.id, on)}
              onOpen={() => {
                if (!entry.read) markRead.mutate([entry.id]);
                onOpen(entry);
              }}
            />
          ))}
        </RepositoryGroup>
      ))}
    </div>
  );
}
