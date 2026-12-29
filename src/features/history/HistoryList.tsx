import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { errorMessage } from "@/shared/errors/commandError";
import { HistoryRow } from "./HistoryRow";
import {
  historyLoaders,
  type HistoryKind,
  type HistoryTarget,
} from "./historyService";

const notes: Record<HistoryKind, string> = {
  commits: "Latest 50 commits on the default branch",
  branches: "All branches",
  events: "Latest 50 events. The provider may report them with a delay",
};

interface Props {
  kind: HistoryKind;
  repository: HistoryTarget;
  load?: (typeof historyLoaders)[HistoryKind];
}

export function HistoryList({ kind, repository, load }: Props) {
  const loader = load ?? historyLoaders[kind];
  const query = useQuery({
    queryKey: ["history", repository.provider, repository.id, kind],
    queryFn: () => loader(repository),
  });

  if (query.isPending) return <Skeleton className="h-40 w-full" />;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          {notes[kind]}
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
            {query.data.map((entry) => (
              <HistoryRow key={entry.key} entry={entry} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
