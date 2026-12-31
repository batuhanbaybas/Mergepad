import { useState } from "react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { RepositoryAvatar } from "@/features/repositories";
import { toneOf } from "@/shared/format/tone";
import { RelativeTime } from "@/shared/format/RelativeTime";
import { reference, type Item } from "./items";
import { kindStyles } from "./kindStyles";

/** More than this is folded, so that the repositories stay in reach. */
const SHOWN = 8;

interface Props {
  items: Item[];
  onOpen: (item: Item) => void;
}

export function AttentionList({ items, onOpen }: Props) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, SHOWN);

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <ul className="divide-y">
        {shown.map((item) => {
          const { label, icon: Icon, tone } = kindStyles[item.kind];
          const { fullName } = item.repository;
          return (
            <li key={item.key}>
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent focus-visible:bg-accent"
                onClick={() => onOpen(item)}
              >
                <RepositoryAvatar
                  fullName={fullName}
                  className={`size-9 text-sm ${toneOf(fullName)}`}
                />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-medium break-words">
                    {item.title}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {fullName} {reference(item.repository, item.number)}
                    {item.who && ` · ${item.who}`}
                    {" · "}
                    <RelativeTime value={item.at} />
                  </span>
                </span>
                <span
                  className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}
                >
                  <Icon className="size-3.5" />
                  <span className="hidden md:inline">{label}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {items.length > SHOWN && (
        <Button
          type="button"
          variant="ghost"
          className="rounded-none border-t"
          onClick={() => setAll(!all)}
        >
          {all ? "Show fewer" : `Show all ${items.length}`}
        </Button>
      )}
    </Card>
  );
}
