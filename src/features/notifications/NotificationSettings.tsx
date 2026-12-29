import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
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
  const available = recent.filter((r) => !watched.has(r.url));
  const shown = new Set([...watched.keys(), ...available.map((r) => r.url)]);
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
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        Choose which repositories notify you, and about what. Turning one on
        starts from now; older activity is not fetched.
      </p>
      {failure != null && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(failure)}
        </p>
      )}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Add a repository</h2>
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Find another repository"
            placeholder="Search all your repositories…"
            className="pl-9"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {all.isFetching && <Skeleton className="h-16 w-full" />}
        {found.map(row)}
        {wanted.length > 1 && all.isSuccess && found.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No other repository matches.
          </p>
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">
          Watching{" "}
          <span className="text-muted-foreground">({watches.length})</span>
        </h2>
        {watches.length === 0 && (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No repository is being watched. Search above to add one.
          </p>
        )}
        {watches.map((w) => row(w.repository))}
      </section>
      {available.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">Recently opened</h2>
          {available.map(row)}
        </section>
      )}
    </div>
  );
}
