import { useQueries } from "@tanstack/react-query";
import { overviewService, type OverviewService } from "./overviewService";
import type { Target } from "./types";

/** How old a summary may be before opening the screen asks again. */
const FRESH_MS = 5 * 60_000;

export function useOverviews(
  targets: Target[],
  service: OverviewService = overviewService,
) {
  return useQueries({
    queries: targets.map(({ repository }) => ({
      // The provider comes second, so that signing out can drop its data.
      queryKey: [
        "overview",
        repository.provider,
        repository.host,
        repository.id,
      ],
      queryFn: () => service.load(repository),
      staleTime: FRESH_MS,
      // What no notification tells still arrives while the screen is open.
      refetchInterval: FRESH_MS,
      refetchOnWindowFocus: true,
      // Kept while elsewhere in the app: asking again costs requests.
      gcTime: Infinity,
    })),
  });
}

export type OverviewQuery = ReturnType<typeof useOverviews>[number];
