import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/atoms/badge";
import { openExternal } from "@/infrastructure/tauri/openExternal";
import type { HistoryEntry } from "./historyService";

export function HistoryRow({ entry }: { entry: HistoryEntry }) {
  const { title, detail, badge, url } = entry;
  const content = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium break-words">{title}</span>
        <span className="block text-xs text-muted-foreground">{detail}</span>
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
      {url ? (
        <button
          type="button"
          className={`${layout} cursor-pointer hover:bg-accent`}
          onClick={() => void openExternal(url)}
        >
          {content}
          <ExternalLink className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ) : (
        <div className={layout}>{content}</div>
      )}
    </li>
  );
}
