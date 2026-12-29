import { useQuery } from "@tanstack/react-query";
import { ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { errorMessage } from "@/shared/errors/commandError";
import { DetailTabs } from "./DetailTabs";
import { openExternal } from "@/infrastructure/tauri/openExternal";
import { getPullRequest } from "./pullRequestService";
import type { RepositoryTarget } from "./types";

interface Props {
  repository: RepositoryTarget;
  number: number;
  load?: typeof getPullRequest;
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
    <div className="flex flex-col gap-4">
      {query.error && (
        <Card role="alert" className="items-center px-6 text-sm text-destructive">
          {errorMessage(query.error)}
        </Card>
      )}
      {summary && (
        <header className="flex flex-col gap-2">
          <h1 className="text-xl font-semibold break-words">{summary.title}</h1>
          <p className="text-sm text-muted-foreground">
            {repository.provider === "github" ? "#" : "!"}
            {summary.number} by {summary.author}
            {summary.isDraft && " · Draft"} · {summary.sourceBranch} →{" "}
            {summary.targetBranch}
          </p>
        </header>
      )}
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
          {query.dataUpdatedAt > 0
            ? `Updated ${new Date(query.dataUpdatedAt).toLocaleTimeString()}`
            : "Try again"}
        </Button>
        {summary && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void openExternal(summary.url)}
          >
            <ExternalLink />
            Open on {repository.provider === "github" ? "GitHub" : "GitLab"}
          </Button>
        )}
      </div>
      {query.data && <DetailTabs detail={query.data} />}
    </div>
  );
}
