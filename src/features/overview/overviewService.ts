import type { Repository } from "@/features/repositories";
import { runCommand } from "@/infrastructure/tauri/command";
import { createGate } from "./gate";
import { overviewSchema, type Overview } from "./types";

const gate = createGate();

export const overviewService = {
  load({ provider, id, fullName }: Repository): Promise<Overview> {
    return gate(provider, async () =>
      overviewSchema.parse(
        await runCommand("get_repository_overview", {
          provider,
          repositoryId: id,
          fullName,
        }),
      ),
    );
  },
};

export type OverviewService = typeof overviewService;
