import type { Entry } from "./types";

export interface Group {
  repository: Entry["repository"];
  entries: Entry[];
  unread: number;
}

/** One group per repository, the one with the latest news first. */
export function groupByRepository(entries: Entry[]): Group[] {
  const groups = new Map<string, Group>();
  const newest = [...entries].sort((a, b) => b.activity.at - a.activity.at);
  for (const entry of newest) {
    const { repository } = entry;
    const group = groups.get(repository.url) ?? {
      repository,
      entries: [],
      unread: 0,
    };
    group.entries.push(entry);
    if (!entry.read) group.unread += 1;
    groups.set(repository.url, group);
  }
  return [...groups.values()];
}
