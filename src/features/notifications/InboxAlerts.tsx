import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import type { InboxService } from "./inboxService";
import { KindIcon } from "./KindIcon";
import { kindLabels, type Entry } from "./types";
import { useInbox } from "./useInbox";

const SHOWN = 3;
const LASTS = 10_000;

function Alert(props: {
  entry: Entry;
  onOpen: () => void;
  onClose: () => void;
}) {
  const { entry, onOpen, onClose } = props;
  const { activity, repository } = entry;
  const [held, setHeld] = useState(false);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  // Stays while the pointer is on it, so it can be read.
  useEffect(() => {
    if (held) return;
    const timer = window.setTimeout(() => close.current(), LASTS);
    return () => window.clearTimeout(timer);
  }, [held]);

  return (
    <Card
      className="flex-row items-start gap-0 border-l-4 border-l-blue-500 py-0 shadow-lg"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 p-3 text-left hover:bg-accent"
        onClick={onOpen}
      >
        <KindIcon kind={activity.kind} />
        <span className="min-w-0">
          <span className="block text-xs text-muted-foreground">
            {kindLabels[activity.kind]} · {repository.fullName}
          </span>
          <span className="line-clamp-2 text-sm font-semibold break-words">
            {activity.title}
          </span>
          {activity.actor && (
            <span className="block text-xs text-muted-foreground">
              {activity.actor}
            </span>
          )}
        </span>
      </button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="m-1"
        aria-label={`Dismiss ${activity.title}`}
        onClick={onClose}
      >
        <X />
      </Button>
    </Card>
  );
}

interface Props {
  onOpen: (entry: Entry) => void;
  onShowAll: () => void;
  service?: InboxService;
}

/** Announces inside the app what reaches the inbox while it is open. */
export function InboxAlerts({ onOpen, onShowAll, service }: Props) {
  const { query, markRead } = useInbox(service);
  const [ids, setIds] = useState<string[]>([]);
  // What was already there is not news; `null` until the first load.
  const seen = useRef<Set<string> | null>(null);
  const entries = query.data?.entries;

  useEffect(() => {
    if (!entries) return;
    const known = seen.current;
    seen.current = new Set([...(known ?? []), ...entries.map((e) => e.id)]);
    if (!known) return;
    const fresh = entries.filter((e) => !e.read && !known.has(e.id));
    if (fresh.length > 0) {
      setIds((current) => [...fresh.map((e) => e.id), ...current]);
    }
  }, [entries]);

  // Read or deleted elsewhere means nothing left to announce.
  const waiting = ids.flatMap(
    (id) => entries?.find((e) => e.id === id && !e.read) ?? [],
  );
  const dismiss = (id: string) =>
    setIds((current) => current.filter((other) => other !== id));

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2"
    >
      {waiting.slice(0, SHOWN).map((entry) => (
        <Alert
          key={entry.id}
          entry={entry}
          onClose={() => dismiss(entry.id)}
          onOpen={() => {
            dismiss(entry.id);
            markRead.mutate([entry.id]);
            onOpen(entry);
          }}
        />
      ))}
      {waiting.length > SHOWN && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="self-end shadow-lg"
          onClick={() => {
            setIds([]);
            onShowAll();
          }}
        >
          {waiting.length - SHOWN} more notifications
        </Button>
      )}
    </div>
  );
}
