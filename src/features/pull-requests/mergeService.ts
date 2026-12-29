import { z } from "zod";
import { runCommand } from "@/infrastructure/tauri/command";
import type { RepositoryTarget } from "./types";

const statusSchema = z.object({
  mergeability: z.enum([
    "ready",
    "conflicts",
    "blocked",
    "behind",
    "draft",
    "checking",
  ]),
  checks: z
    .object({
      name: z.string(),
      state: z.enum(["success", "failure", "pending", "neutral"]),
      detail: z.string(),
    })
    .array(),
});
export type MergeStatus = z.infer<typeof statusSchema>;
export type MergeMethod = "merge" | "squash" | "rebase";

const args = ({ provider, id, fullName }: RepositoryTarget, number: number) => ({
  provider,
  repositoryId: id,
  fullName,
  number,
});

export const mergeService = {
  async status(repository: RepositoryTarget, number: number, head: string) {
    return statusSchema.parse(
      await runCommand("get_merge_status", {
        ...args(repository, number),
        head,
      }),
    );
  },
  async merge(
    repository: RepositoryTarget,
    number: number,
    head: string,
    method: MergeMethod,
  ) {
    await runCommand("merge_pull_request", {
      ...args(repository, number),
      head,
      method,
    });
  },
  async close(repository: RepositoryTarget, number: number) {
    await runCommand("close_pull_request", args(repository, number));
  },
};

export type MergeService = typeof mergeService;
