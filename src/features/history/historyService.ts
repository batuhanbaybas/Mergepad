import { z } from "zod";
import { runCommand } from "@/infrastructure/tauri/command";
import { changedFileSchema } from "@/shared/diff/changedFile";

export interface HistoryTarget {
  provider: "github" | "gitlab";
  id: string;
  fullName: string;
}

const commitSchema = z.object({
  sha: z.string(),
  title: z.string(),
  author: z.string(),
  committedAt: z.string(),
});
const detailSchema = z.object({
  message: z.string(),
  author: z.string(),
  committedAt: z.string(),
  files: changedFileSchema.array(),
});
const branchSchema = z.object({
  name: z.string(),
  isProtected: z.boolean(),
  isDefault: z.boolean(),
  sha: z.string(),
});
export type BranchInfo = z.infer<typeof branchSchema>;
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
  branch: z.string().nullable(),
  pullRequest: z.number().nullable(),
});

/** Where a row leads; always a screen of this app. */
export type Destination =
  | { type: "commit"; sha: string }
  | { type: "branch"; name: string }
  | { type: "pull"; number: number };

export interface HistoryEntry {
  key: string;
  title: string;
  detail: string;
  badge?: string;
  to?: Destination;
  branch?: BranchInfo;
}

const when = (value: string) => new Date(value).toLocaleString();

function run(
  command: string,
  { provider, id, fullName }: HistoryTarget,
  extra: Record<string, unknown> = {},
) {
  return runCommand(command, {
    provider,
    repositoryId: id,
    fullName,
    ...extra,
  });
}

export async function listCommits(
  target: HistoryTarget,
  branch?: string,
): Promise<HistoryEntry[]> {
  const response = await run("list_commits", target, { branch });
  return commitSchema
    .array()
    .parse(response)
    .map((commit) => ({
      key: commit.sha,
      title: commit.title,
      detail: `${commit.author} · ${when(commit.committedAt)}`,
      badge: commit.sha.slice(0, 7),
      to: { type: "commit", sha: commit.sha },
    }));
}

export async function listBranches(
  target: HistoryTarget,
): Promise<HistoryEntry[]> {
  const response = await run("list_branches", target);
  // The default branch first, then the protected ones.
  const rank = (b: BranchInfo) => (b.isDefault ? 0 : b.isProtected ? 1 : 2);
  return branchSchema
    .array()
    .parse(response)
    .sort((a, b) => rank(a) - rank(b))
    .map((branch) => ({ key: branch.name, title: branch.name, detail: "", branch }));
}

/** The app refuses protected, default and since-changed branches. */
export async function deleteBranch(target: HistoryTarget, branch: BranchInfo) {
  await run("delete_branch", target, { name: branch.name, seenSha: branch.sha });
}

export async function listEvents(
  target: HistoryTarget,
): Promise<HistoryEntry[]> {
  const response = await run("list_events", target);
  return eventSchema
    .array()
    .parse(response)
    .map((event) => ({
      key: event.id,
      title: `${event.actor} ${event.summary}`,
      detail: when(event.createdAt),
      badge: event.kind === "pullRequest" ? "pull request" : event.kind,
      to:
        event.pullRequest !== null
          ? { type: "pull", number: event.pullRequest }
          : event.branch !== null
            ? { type: "branch", name: event.branch }
            : undefined,
    }));
}

export async function getCommit(target: HistoryTarget, sha: string) {
  return detailSchema.parse(await run("get_commit", target, { sha }));
}
