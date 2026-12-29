import { runCommand } from "@/infrastructure/tauri/command";
import { pageSchema } from "@/shared/pagination/page";
import {
  detailSchema,
  pullRequestSchema,
  type RepositoryTarget,
} from "./types";

export async function listPullRequests({
  provider,
  id,
  fullName,
}: RepositoryTarget,
  page: number,
) {
  const response = await runCommand("list_pull_requests", {
    provider,
    repositoryId: id,
    fullName,
    page,
  });
  return pageSchema(pullRequestSchema).parse(response);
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
