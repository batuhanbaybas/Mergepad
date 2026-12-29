import { z } from "zod";
import { runCommand } from "@/infrastructure/tauri/command";

export interface HistoryTarget {
  provider: "github" | "gitlab";
  id: string;
  fullName: string;
  /** Web address of the repository. */
  url: string;
}

const commitSchema = z.object({
  sha: z.string(),
  title: z.string(),
  author: z.string(),
  committedAt: z.string(),
  url: z.string(),
});
const branchSchema = z.object({ name: z.string(), isProtected: z.boolean() });
const eventSchema = z.object({
  id: z.string(),
  actor: z.string(),
  kind: z.enum([
    "push",
    "branch",
    "tag",
    "pullRequest",
    "review",
    "comment",
    "issue",
    "release",
    "other",
  ]),
  summary: z.string(),
  createdAt: z.string(),
});

/** One line of any history list. */
export interface HistoryEntry {
  key: string;
  title: string;
  detail: string;
  badge?: string;
  url?: string;
}

const when = (value: string) => new Date(value).toLocaleString();

function branchUrl({ provider, url }: HistoryTarget, name: string) {
  const tree = provider === "github" ? "tree" : "-/tree";
  return `${url}/${tree}/${name.split("/").map(encodeURIComponent).join("/")}`;
}

function run(command: string, { provider, id, fullName }: HistoryTarget) {
  return runCommand(command, { provider, repositoryId: id, fullName });
}

export const historyLoaders = {
  async commits(target: HistoryTarget): Promise<HistoryEntry[]> {
    const found = commitSchema.array().parse(await run("list_commits", target));
    return found.map((commit) => ({
      key: commit.sha,
      title: commit.title,
      detail: `${commit.author} · ${when(commit.committedAt)}`,
      badge: commit.sha.slice(0, 7),
      url: commit.url,
    }));
  },
  async branches(target: HistoryTarget): Promise<HistoryEntry[]> {
    const found = branchSchema
      .array()
      .parse(await run("list_branches", target));
    return found.map((branch) => ({
      key: branch.name,
      title: branch.name,
      detail: branch.isProtected ? "Protected branch" : "Branch",
      url: branchUrl(target, branch.name),
    }));
  },
  async events(target: HistoryTarget): Promise<HistoryEntry[]> {
    const found = eventSchema.array().parse(await run("list_events", target));
    return found.map((event) => ({
      key: event.id,
      title: `${event.actor} ${event.summary}`,
      detail: when(event.createdAt),
      badge: event.kind === "pullRequest" ? "pull request" : event.kind,
    }));
  },
};

export type HistoryKind = keyof typeof historyLoaders;
