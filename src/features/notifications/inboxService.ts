import type { Repository } from "@/features/repositories";
import { runCommand } from "@/infrastructure/tauri/command";
import { inboxSchema, type Kind } from "./types";

export const inboxService = {
  async load() {
    return inboxSchema.parse(await runCommand("get_inbox", {}));
  },
  /** `null` stops watching the repository. */
  async watch(
    repository: Repository,
    kinds: Kind[] | null,
    includeOwn: boolean,
  ) {
    await runCommand("set_watch", { repository, kinds, includeOwn });
  },
  /** `null` marks everything. */
  async markRead(ids: string[] | null) {
    await runCommand("mark_read", { ids });
  },
  async remove(ids: string[]) {
    await runCommand("delete_notifications", { ids });
  },
  async checkNow() {
    await runCommand("check_now", {});
  },
};

export type InboxService = typeof inboxService;
