import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { ConnectionState } from "./ConnectionState";
import { RepositoryList } from "./RepositoryList";
import type { Provider, Repository } from "./types";

interface Props {
  provider: Provider;
  title: string;
  load: (provider: Provider) => Promise<Repository[]>;
  currentKey: string;
  onOpen: (repository: Repository) => void;
}

export function ProviderRepositories(props: Props) {
  const { provider, title, load, ...selection } = props;
  const query = useQuery({
    queryKey: ["repositories", provider],
    queryFn: () => load(provider),
    staleTime: 5 * 60 * 1000,
  });
  const retry = () => void query.refetch();

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-2" aria-label={`Loading ${title}`}>
        {[0, 1, 2, 3, 4].map((row) => (
          <Skeleton key={row} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {query.error && (
        <ConnectionState title={title} error={query.error} onRetry={retry} />
      )}
      {query.data && (
        <>
          <RepositoryList repositories={query.data} {...selection} />
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            Last updated {new Date(query.dataUpdatedAt).toLocaleTimeString()}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={retry}
              disabled={query.isFetching}
            >
              <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
              Refresh
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
