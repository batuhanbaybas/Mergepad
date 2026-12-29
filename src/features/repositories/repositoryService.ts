import { runCommand } from "../../infrastructure/tauri/command";
import { repositorySchema, type Provider, type Repository } from "./types";

export async function listRepositories(
  provider: Provider,
): Promise<Repository[]> {
  const response = await runCommand("list_repositories", { provider });
  return repositorySchema.array().parse(response);
}
