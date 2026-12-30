import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/atoms/badge";
import { RelativeTime } from "@/shared/format/RelativeTime";
import { Avatar } from "@/shared/comments/Avatar";
import type { Destination, HistoryEntry } from "./historyService";

interface Props {
  entry: HistoryEntry;
  onSelect: (to: Destination) => void;
}

export function HistoryRow({ entry, onSelect }: Props) {
  const { title, detail, at, badge, to, author } = entry;
  const content = (
    <>
      {author && <Avatar name={author.name} url={author.avatarUrl} />}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium break-words">{title}</span>
        <span className="block text-xs text-muted-foreground">
          {author && (
            <>
              <span className="font-semibold text-foreground">
                {author.name}
              </span>
              {" committed · "}
            </>
          )}
          {detail}
          {at && <RelativeTime value={at} />}
        </span>
      </span>
      {badge && (
        <Badge variant="outline" className="font-mono">
          {badge}
        </Badge>
      )}
    </>
  );
  const layout = "flex w-full items-center gap-3 px-4 py-3 text-left";

  return (
    <li>
      {to ? (
        <button
          type="button"
          className={`${layout} cursor-pointer hover:bg-accent`}
          onClick={() => onSelect(to)}
        >
          {content}
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ) : (
        <div className={layout}>{content}</div>
      )}
    </li>
  );
}
