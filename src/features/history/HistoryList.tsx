import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { AuthorGroups } from "@/shared/grouping/AuthorGroups";
import { GroupToggle } from "@/shared/grouping/GroupToggle";
import { useGroupByAuthor } from "@/shared/grouping/useGroupByAuthor";
import { errorMessage } from "@/shared/errors/commandError";
import { Pager } from "@/shared/pagination/Pager";
import type { Page } from "@/shared/pagination/page";
import { HistoryRow } from "./HistoryRow";
import type { Destination, HistoryEntry } from "./historyService";

interface Props {
  queryKey: readonly string[];
  note: string;
  load: (page: number) => Promise<Page<HistoryEntry>>;
  page: number;
  onPage: (page: number) => void;
  onSelect: (to: Destination) => void;
  renderRow?: (entry: HistoryEntry) => ReactNode;
}

export function HistoryList(props: Props) {
  const { queryKey, note, load, page, onPage, onSelect, renderRow } = props;
  const query = useQuery({
    queryKey: [...queryKey, page],
    queryFn: () => load(page),
  });

  const [grouped, setGrouped] = useGroupByAuthor();

  if (query.isPending) return <Skeleton className="h-40 w-full" />;

  const items = query.data?.items ?? [];
  // Only commits name an author; branches and activity stay a plain list.
  const canGroup = !renderRow && items.some((entry) => entry.author);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-end gap-2 text-sm text-muted-foreground">
        <span className="mr-auto">
          {note}
          {query.dataUpdatedAt > 0 &&
            ` · ${new Date(query.dataUpdatedAt).toLocaleTimeString()}`}
        </span>
        {canGroup && <GroupToggle grouped={grouped} onChange={setGrouped} />}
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
      {query.data?.items.length === 0 && (
        <Card className="items-center text-sm text-muted-foreground">
          Nothing here yet.
        </Card>
      )}
      {canGroup && grouped ? (
        <AuthorGroups
          items={items}
          noun="commit"
          authorOf={(entry) => entry.author ?? { name: "Unknown" }}
          renderRow={(entry) => (
            // The group already names the author.
            <HistoryRow
              key={entry.key}
              entry={{ ...entry, author: undefined }}
              onSelect={onSelect}
            />
          )}
        />
      ) : (
        items.length > 0 && (
          <Card className="overflow-hidden py-0">
            <ul className="divide-y">
              {items.map(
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
        )
      )}
      <Pager
        page={page}
        hasNext={query.data?.hasNext ?? false}
        onPage={onPage}
      />
    </div>
  );
}
