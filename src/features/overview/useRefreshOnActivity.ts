import { useEffect, useRef } from "react";
import { repositoryKey } from "@/features/repositories";
import type { Target } from "./types";
import type { OverviewQuery } from "./useOverviews";

/**
 * Reads a repository again when something happened there after it was last
 * read, such as a merge done elsewhere. Once per event, so that a failing
 * read is not repeated.
 */
export function useRefreshOnActivity(
  targets: Target[],
  queries: OverviewQuery[],
  /** Unix seconds of the latest event, by repository key. */
  activity: ReadonlyMap<string, number> | undefined,
) {
  const handled = useRef(new Map<string, number>());
  useEffect(() => {
    targets.forEach(({ repository }, index) => {
      const key = repositoryKey(repository);
      const at = activity?.get(key);
      const query = queries[index];
      if (at === undefined || query.isFetching) return;
      if (query.dataUpdatedAt === 0 || at * 1000 <= query.dataUpdatedAt) return;
      if (handled.current.get(key) === at) return;
      handled.current.set(key, at);
      void query.refetch();
    });
  });
}
