import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { BranchRoute } from "@/shared/branches/BranchRoute";
import { errorMessage } from "@/shared/errors/commandError";
import { DetailTabs } from "./DetailTabs";
import type { Outcome } from "./MergeBox";
import { getPullRequest } from "./pullRequestService";
import type { RepositoryTarget } from "./types";

interface Props {
  repository: RepositoryTarget;
  number: number;
  load?: typeof getPullRequest;
  onEnded?: (outcome: Outcome) => void;
  /** After a verdict was given. */
  onReviewed?: () => void;
}

export function PullRequestDetailView(props: Props) {
  const { repository, number, load = getPullRequest } = props;
  const query = useQuery({
    queryKey: ["pullRequests", repository.provider, repository.id, number],
    queryFn: () => load(repository, number),
  });

  if (query.isPending) return <Skeleton className="h-60 w-full" />;
  const summary = query.data?.summary;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {query.error && (
        <Card role="alert" className="items-center px-6 text-sm text-destructive">
          {errorMessage(query.error)}
        </Card>
      )}
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {summary && (
            <>
              <h1 className="text-lg font-semibold break-words">
                {summary.title}
              </h1>
              <p className="text-xs text-muted-foreground">
                {repository.provider === "github" ? "#" : "!"}
                {summary.number} by {summary.author}
                {summary.isDraft && " · Draft"}
              </p>
              <div className="mt-1.5 flex">
                <BranchRoute
                  source={summary.sourceBranch}
                  target={summary.targetBranch}
                />
              </div>
            </>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0 text-xs text-muted-foreground"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
          {query.dataUpdatedAt > 0
            ? `Updated ${new Date(query.dataUpdatedAt).toLocaleTimeString()}`
            : "Try again"}
        </Button>
      </header>
      {query.data && <DetailTabs
          repository={repository}
          detail={query.data}
          onEnded={props.onEnded}
          onReviewed={props.onReviewed}
        />}
    </div>
  );
}
