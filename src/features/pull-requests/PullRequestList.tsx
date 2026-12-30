import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { AuthorGroups } from "@/shared/grouping/AuthorGroups";
import { GroupToggle } from "@/shared/grouping/GroupToggle";
import { useGroupByAuthor } from "@/shared/grouping/useGroupByAuthor";
import { errorMessage } from "@/shared/errors/commandError";
import { Pager } from "@/shared/pagination/Pager";
import { PullRequestRow } from "./PullRequestRow";
import { listPullRequests } from "./pullRequestService";
import type { RepositoryTarget } from "./types";

interface Props {
  repository: RepositoryTarget;
  /** The signed-in username. */
  me?: string;
  onOpen: (number: number) => void;
  load?: typeof listPullRequests;
  page: number;
  onPage: (page: number) => void;
}

export function PullRequestList(props: Props) {
  const { repository, me, onOpen, page, onPage } = props;
  const { load = listPullRequests } = props;
  const query = useQuery({
    queryKey: ["pullRequests", repository.provider, repository.id, "list", page],
    queryFn: () => load(repository, page),
  });
  const noun = repository.provider === "github" ? "pull" : "merge";

  const [grouped, setGrouped] = useGroupByAuthor();

  if (query.isPending) return <Skeleton className="h-40 w-full" />;

  const items = query.data?.items ?? [];
  const row = (pullRequest: (typeof items)[number]) => (
    <PullRequestRow
      key={pullRequest.number}
      pullRequest={pullRequest}
      me={me}
      prefix={repository.provider === "github" ? "#" : "!"}
      onOpen={onOpen}
    />
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-end gap-2 text-sm text-muted-foreground">
        <span className="mr-auto">
          Open {noun} requests
          {query.dataUpdatedAt > 0 &&
            ` · ${new Date(query.dataUpdatedAt).toLocaleTimeString()}`}
        </span>
        {items.length > 0 && (
          <GroupToggle grouped={grouped} onChange={setGrouped} />
        )}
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
          No open {noun} requests.
        </Card>
      )}
      {grouped ? (
        <AuthorGroups
          items={items}
          noun="request"
          authorOf={(pullRequest) => ({ name: pullRequest.author })}
          renderRow={row}
        />
      ) : (
        items.length > 0 && (
          <Card className="overflow-hidden py-0">
            <ul className="divide-y">{items.map(row)}</ul>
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
