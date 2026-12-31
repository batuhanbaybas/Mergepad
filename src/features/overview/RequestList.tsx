import { useState } from "react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Avatar } from "@/shared/comments/Avatar";
import type { Row } from "./items";
import { kindStyles } from "./kindStyles";
import { RequestInfo } from "./RequestInfo";

/** More than this is folded, so that the repositories stay in reach. */
const SHOWN = 8;

interface Props {
  items: Row[];
  onOpen: (item: Row) => void;
}

export function RequestList({ items, onOpen }: Props) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, SHOWN);

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <ul className="divide-y">
        {shown.map((item) => {
          const style = item.kind && kindStyles[item.kind];
          const who = item.request?.author ?? item.mention?.actor ?? "";
          return (
            <li key={item.key}>
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent focus-visible:bg-accent"
                onClick={() => onOpen(item)}
              >
                <Avatar name={who} url={item.request?.avatarUrl ?? null} />
                <RequestInfo row={item} />
                {style && (
                  <span
                    className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${style.tone}`}
                  >
                    <style.icon className="size-3.5" />
                    <span className="hidden md:inline">{style.label}</span>
                  </span>
                )}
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
