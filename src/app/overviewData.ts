import type { Entry, Watch } from "@/features/notifications";
import type { Mention, Target } from "@/features/overview";
import { repositoryKey, type Repository } from "@/features/repositories";

/** Everything the user follows: what notifies, then what was opened lately. */
export function overviewTargets(
  watches: Pick<Watch, "repository">[],
  recent: Repository[],
): Target[] {
  const targets = new Map<string, Target>();
  for (const { repository } of watches) {
    targets.set(repositoryKey(repository), { repository, watched: true });
  }
  for (const repository of recent) {
    const key = repositoryKey(repository);
    if (!targets.has(key)) targets.set(key, { repository, watched: false });
  }
  return [...targets.values()].sort((a, b) =>
    a.repository.fullName.localeCompare(b.repository.fullName),
  );
}

export function unreadMentions(entries: Entry[]): Mention[] {
  return entries
    .filter((e) => !e.read && e.activity.kind === "mentioned")
    .map(({ id, repository, activity }) => ({
      id,
      repository,
      number: activity.number,
      title: activity.title,
      actor: activity.actor,
      at: activity.at,
    }));
}

/** When something last happened in each repository, in Unix seconds. */
export function latestActivity(entries: Entry[]): Map<string, number> {
  const latest = new Map<string, number>();
  for (const { repository, activity } of entries) {
    const key = repositoryKey(repository);
    latest.set(key, Math.max(latest.get(key) ?? 0, activity.at));
  }
  return latest;
}
