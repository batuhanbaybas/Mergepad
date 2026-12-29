import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { errorMessage } from "@/shared/errors/commandError";
import { Pager } from "@/shared/pagination/Pager";
import { PullRequestRow } from "./PullRequestRow";
import { listPullRequests } from "./pullRequestService";
import type { RepositoryTarget } from "./types";

interface Props {
  repository: RepositoryTarget;
  onOpen: (number: number) => void;
  load?: typeof listPullRequests;
  page: number;
  onPage: (page: number) => void;
}

export function PullRequestList(props: Props) {
  const { repository, onOpen, page, onPage } = props;
  const { load = listPullRequests } = props;
  const query = useQuery({
    queryKey: ["pullRequests", repository.provider, repository.id, "list", page],
    queryFn: () => load(repository, page),
  });
  const noun = repository.provider === "github" ? "pull" : "merge";

  if (query.isPending) return <Skeleton className="h-40 w-full" />;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Open {noun} requests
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
      {query.data?.items.length === 0 && (
        <Card className="items-center text-sm text-muted-foreground">
          No open {noun} requests.
        </Card>
      )}
      {query.data && query.data.items.length > 0 && (
        <Card className="overflow-hidden py-0">
          <ul className="divide-y">
            {query.data.items.map((pullRequest) => (
              <PullRequestRow
                key={pullRequest.number}
                pullRequest={pullRequest}
                prefix={repository.provider === "github" ? "#" : "!"}
                onOpen={onOpen}
              />
            ))}
          </ul>
        </Card>
      )}
      <Pager
        page={page}
        hasNext={query.data?.hasNext ?? false}
        onPage={onPage}
      />
    </div>
  );
}
