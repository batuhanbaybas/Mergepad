import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Input } from "@/components/ui/atoms/input";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import type { Repository } from "@/features/repositories";
import { errorMessage } from "@/shared/errors/commandError";
import type { InboxService } from "./inboxService";
import { RepositorySettings } from "./RepositorySettings";
import { useInbox } from "./useInbox";

interface Props {
  /** Repositories the user has opened lately. */
  recent: Repository[];
  /** Every repository the signed-in accounts can see, for searching. */
  loadAll: () => Promise<Repository[]>;
  service?: InboxService;
}

export function NotificationSettings({ recent, loadAll, service }: Props) {
  const { query, watch } = useInbox(service);
  const [search, setSearch] = useState("");
  const wanted = search.trim().toLowerCase();
  const all = useQuery({
    queryKey: ["repositories", "all"],
    queryFn: loadAll,
    enabled: wanted.length > 1,
  });

  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  const watches = query.data?.watches ?? [];
  const watched = new Map(watches.map((w) => [w.repository.url, w]));
  const listed = [
    ...watches.map((w) => w.repository),
    ...recent.filter((r) => !watched.has(r.url)),
  ];
  const shown = new Set(listed.map((r) => r.url));
  const found = (all.data ?? [])
    .filter((r) => !shown.has(r.url))
    .filter((r) => wanted && r.fullName.toLowerCase().includes(wanted))
    .slice(0, 8);
  const failure = query.error ?? watch.error ?? all.error;

  const row = (repository: Repository) => (
    <RepositorySettings
      key={repository.url}
      repository={repository}
      watch={watched.get(repository.url)}
      disabled={watch.isPending}
      onChange={(kinds, includeOwn) =>
        watch.mutate({ repository, kinds, includeOwn })
      }
    />
  );

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Turning a repository on starts from now; older activity is not
        fetched.
      </p>
      {failure != null && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(failure)}
        </p>
      )}
      {listed.map(row)}
      <Input
        aria-label="Find another repository"
        placeholder="Find another repository…"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {all.isFetching && <Skeleton className="h-12 w-full" />}
      {found.map(row)}
    </div>
  );
}
