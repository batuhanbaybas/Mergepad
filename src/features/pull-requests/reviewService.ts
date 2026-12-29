import { runCommand } from "@/infrastructure/tauri/command";
import type { RepositoryTarget } from "./types";

export type Verdict = "comment" | "requestChanges" | "approve";

const args = ({ provider, id, fullName }: RepositoryTarget, number: number) => ({
  provider,
  repositoryId: id,
  fullName,
  number,
});

export const reviewService = {
  async comment(repository: RepositoryTarget, number: number, body: string) {
    await runCommand("add_comment", { ...args(repository, number), body });
  },
  async submit(
    repository: RepositoryTarget,
    number: number,
    head: string,
    verdict: Verdict,
    body: string,
  ) {
    await runCommand("submit_review", {
      ...args(repository, number),
      head,
      verdict,
      body,
    });
  },
};

export type ReviewService = typeof reviewService;
