import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { Repository } from "@/features/repositories";
import { onAppEvent } from "@/infrastructure/tauri/events";
import { inboxService, type InboxService } from "./inboxService";
import type { Kind } from "./types";

const queryKey = ["inbox"];

/** The stored inbox; the checking itself happens in the desktop process. */
export function useInbox(service: InboxService = inboxService) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: () => service.load(),
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
  });
  // The desktop process says when a check has stored something.
  useEffect(
    () =>
      onAppEvent("inbox-changed", () => {
        void client.invalidateQueries({ queryKey });
      }),
    [client],
  );
  const reload = () => client.invalidateQueries({ queryKey });

  const watch = useMutation({
    mutationFn: (change: {
      repository: Repository;
      kinds: Kind[] | null;
      includeOwn: boolean;
    }) =>
      service.watch(change.repository, change.kinds, change.includeOwn),
    onSuccess: reload,
  });
  const markRead = useMutation({
    mutationFn: (ids: string[] | null) => service.markRead(ids),
    onSuccess: reload,
  });
  const remove = useMutation({
    mutationFn: (ids: string[]) => service.remove(ids),
    onSuccess: reload,
  });
  const check = useMutation({
    mutationFn: () => service.checkNow(),
    onSettled: reload,
  });
  const unread = query.data?.entries.filter((e) => !e.read).length ?? 0;

  return { query, unread, watch, markRead, remove, check };
}
