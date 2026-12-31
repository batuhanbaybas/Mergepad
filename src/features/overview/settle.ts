import type { QueryClient } from "@tanstack/react-query";
import type { Repository } from "@/features/repositories";
import type { Overview } from "./types";

/**
 * Call after acting on a request here, so that the summary does not go on
 * asking for it. `ended`: it was merged or closed.
 */
export function settleRequest(
  client: QueryClient,
  { provider, host, id }: Pick<Repository, "provider" | "host" | "id">,
  number: number,
  ended: boolean,
) {
  const queryKey = ["overview", provider, host, id];
  client.setQueryData<Overview>(
    queryKey,
    (found) => {
      if (!found) return found;
      const left = <T extends { number: number }>(list: T[]) =>
        list.filter((r) => r.number !== number);
      return {
        ...found,
        open: ended ? Math.max(found.open - 1, 0) : found.open,
        waiting: left(found.waiting),
        others: ended ? left(found.others) : found.others,
      };
    },
    // Still as old as it was: only this one request is known about.
    { updatedAt: client.getQueryState(queryKey)?.dataUpdatedAt },
  );
  void client.invalidateQueries({ queryKey });
}
