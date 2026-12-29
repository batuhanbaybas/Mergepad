import { openUrl } from "@tauri-apps/plugin-opener";
import { runCommand } from "@/infrastructure/tauri/command";
import {
  detailSchema,
  pullRequestSchema,
  type RepositoryTarget,
} from "./types";

export async function listPullRequests({
  provider,
  id,
  fullName,
}: RepositoryTarget) {
  const response = await runCommand("list_pull_requests", {
    provider,
    repositoryId: id,
    fullName,
  });
  return pullRequestSchema.array().parse(response);
}

export async function getPullRequest(
  { provider, id, fullName }: RepositoryTarget,
  number: number,
) {
  const response = await runCommand("get_pull_request", {
    provider,
    repositoryId: id,
    fullName,
    number,
  });
  return detailSchema.parse(response);
}

/** Opens only web links; content here is written by other people. */
export async function openExternal(url: string) {
  if (/^https?:\/\//i.test(url)) await openUrl(url);
}
