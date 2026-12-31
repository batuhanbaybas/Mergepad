import { CircleCheck, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { repositoryKey } from "@/features/repositories";
import { FilterTiles } from "./FilterTiles";
import {
  collectItems,
  collectOthers,
  type Kind,
  type Row,
} from "./items";
import type { OverviewService } from "./overviewService";
import { ProjectCard } from "./ProjectCard";
import { RequestList } from "./RequestList";
import type { Mention, Target } from "./types";
import { useRefreshOnActivity } from "./useRefreshOnActivity";
import { useOverviews } from "./useOverviews";

interface Props {
  targets: Target[];
  mentions: Mention[];
  /** When something last happened in each repository, by its key. */
  activity?: ReadonlyMap<string, number>;
  service?: OverviewService;
  onOpenRepository: (target: Target) => void;
  onOpenRequest: (target: Pick<Target, "repository">, number: number) => void;
  onOpenMention: (mention: Mention) => void;
}

export function OverviewView(props: Props) {
  const { targets, mentions, service } = props;
  const [only, setOnly] = useState<Kind | null>(null);
  const queries = useOverviews(targets, service);
  useRefreshOnActivity(targets, queries, props.activity);
  const rows = targets.map((target, index) => ({
    target,
    query: queries[index],
    data: queries[index].data,
    readAt: queries[index].dataUpdatedAt,
  }));
  const items = collectItems(rows, mentions);
  const others = collectOthers(rows, items);
  // A kind with nothing left no longer narrows anything.
  const current = items.some((i) => i.kind === only) ? only : null;
  const listed = current ? items.filter((i) => i.kind === current) : items;
  const of = ({ repository }: Target) => {
    const key = repositoryKey(repository);
    return items.filter((i) => repositoryKey(i.repository) === key);
  };
  // Where something waits goes first, then what could not be read.
  const weight = (row: (typeof rows)[number]) =>
    of(row.target).length * 2 + (row.query.error ? 1 : 0);
  const sorted = [...rows].sort((a, b) => weight(b) - weight(a));
  // "Nothing" is only claimed once everything has been read.
  const complete = queries.every((q) => q.data && !q.error);
  const fetching = queries.some((q) => q.isFetching);
  const open = (item: Row) =>
    item.mention
      ? props.onOpenMention(item.mention)
      : props.onOpenRequest(item, item.number);

  if (targets.length === 0) {
    return (
      <Card className="items-center px-4 text-sm">
        Open a repository, or turn its notifications on, to see it here.
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-end gap-3">
        <div className="mr-auto">
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p role="status" className="text-sm text-muted-foreground">
            {items.length > 0
              ? `${items.length} ${items.length === 1 ? "thing needs" : "things need"} you`
              : complete
                ? "You're all caught up."
                : fetching
                  ? "Checking your repositories…"
                  : "Some repositories could not be checked."}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={fetching}
          onClick={() => queries.forEach((q) => void q.refetch())}
        >
          <RefreshCw className={fetching ? "animate-spin" : ""} />
          Refresh
        </Button>
      </header>
      <FilterTiles items={items} current={current} onChange={setOnly} />
      <section aria-labelledby="attention" className="flex flex-col gap-2">
        <h2 id="attention" className="text-sm font-semibold">
          Needs your attention
        </h2>
        {listed.length > 0 && <RequestList items={listed} onOpen={open} />}
        {items.length === 0 && fetching && <Skeleton className="h-24" />}
        {items.length === 0 && !fetching && (
          <Card className="flex-row items-center gap-2 px-4 py-3 text-sm text-muted-foreground">
            {complete && (
              <CircleCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
            )}
            {complete
              ? "Nothing needs you right now."
              : "Nothing found in what could be read."}
          </Card>
        )}
      </section>
      {others.length > 0 && (
        <section aria-labelledby="others" className="flex flex-col gap-2">
          <h2 id="others" className="text-sm font-semibold">
            Other open pull requests
          </h2>
          <RequestList items={others} onOpen={open} />
        </section>
      )}
      <section aria-labelledby="projects" className="flex flex-col gap-2">
        <h2 id="projects" className="text-sm font-semibold">
          Repositories
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map(({ target, query }) => (
            <ProjectCard
              key={repositoryKey(target.repository)}
              target={target}
              query={query}
              items={of(target)}
              onOpen={() => props.onOpenRepository(target)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
