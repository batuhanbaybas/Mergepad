import type { Repository } from "./types";

/** Groups by the namespace before the last slash, keeping input order. */
export function groupByOwner(
  repositories: Repository[],
): [string, Repository[]][] {
  const groups = new Map<string, Repository[]>();
  for (const repository of repositories) {
    const slash = repository.fullName.lastIndexOf("/");
    const owner = repository.fullName.slice(0, Math.max(slash, 0));
    const group = groups.get(owner);
    if (group) group.push(repository);
    else groups.set(owner, [repository]);
  }
  return [...groups];
}
