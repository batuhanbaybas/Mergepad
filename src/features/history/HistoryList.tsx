import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { errorMessage } from "@/shared/errors/commandError";
import { HistoryRow } from "./HistoryRow";
import type { Destination, HistoryEntry } from "./historyService";

interface Props {
  queryKey: readonly string[];
  note: string;
  load: () => Promise<HistoryEntry[]>;
  onSelect: (to: Destination) => void;
  renderRow?: (entry: HistoryEntry) => ReactNode;
}

export function HistoryList(props: Props) {
  const { queryKey, note, load, onSelect, renderRow } = props;
  const query = useQuery({ queryKey, queryFn: load });

  if (query.isPending) return <Skeleton className="h-40 w-full" />;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          {note}
          {query.dataUpdatedAt > 0 &&
            ` · ${new Date(query.dataUpdatedAt).toLocaleTimeString()}`}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
          Refresh
        </Button>
      </div>
      {query.error && (
        <Card role="alert" className="items-center px-6 text-sm text-destructive">
          {errorMessage(query.error)}
        </Card>
      )}
      {query.data?.length === 0 && (
        <Card className="items-center text-sm text-muted-foreground">
          Nothing here yet.
        </Card>
      )}
      {query.data && query.data.length > 0 && (
        <Card className="overflow-hidden py-0">
          <ul className="divide-y">
            {query.data.map(
              renderRow ??
                ((entry) => (
                  <HistoryRow
                    key={entry.key}
                    entry={entry}
                    onSelect={onSelect}
                  />
                )),
            )}
          </ul>
        </Card>
      )}
    </div>
  );
}
