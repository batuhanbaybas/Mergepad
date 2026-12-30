import { z } from "zod";
import { runCommand } from "@/infrastructure/tauri/command";
import { changedFileSchema } from "@/shared/diff/changedFile";
import { pageSchema, type Page } from "@/shared/pagination/page";

export interface HistoryTarget {
  provider: "github" | "gitlab" | "gitlabServer";
  id: string;
  fullName: string;
}

const commitSchema = z.object({
  sha: z.string(),
  title: z.string(),
  author: z.string(),
  avatarUrl: z.string().nullable(),
  committedAt: z.string(),
});
const detailSchema = z.object({
  message: z.string(),
  author: z.string(),
  avatarUrl: z.string().nullable(),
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
  /** When it happened, shown relative to now. */
  at?: string;
  /** Who wrote it; shown with their picture. */
  author?: { name: string; avatarUrl: string | null };
  badge?: string;
  to?: Destination;
  branch?: BranchInfo;
}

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
  page: number,
  branch?: string,
): Promise<Page<HistoryEntry>> {
  const response = await run("list_commits", target, { branch, page });
  const { items, hasNext } = pageSchema(commitSchema).parse(response);
  return {
    hasNext,
    items: items.map((commit) => ({
      key: commit.sha,
      title: commit.title,
      detail: "",
      at: commit.committedAt,
      author: { name: commit.author, avatarUrl: commit.avatarUrl },
      badge: commit.sha.slice(0, 7),
      to: { type: "commit", sha: commit.sha },
    })),
  };
}

export async function listBranches(
  target: HistoryTarget,
  page: number,
): Promise<Page<HistoryEntry>> {
  const response = await run("list_branches", target, { page });
  const { items, hasNext } = pageSchema(branchSchema).parse(response);
  // On each page: the default branch first, then the protected ones.
  const rank = (b: BranchInfo) => (b.isDefault ? 0 : b.isProtected ? 1 : 2);
  return {
    hasNext,
    items: items
      .sort((a, b) => rank(a) - rank(b))
      .map((branch) => ({
        key: branch.name,
        title: branch.name,
        detail: "",
        branch,
      })),
  };
}

/** `null` when it does not exist. */
export async function getBranch(target: HistoryTarget, name: string) {
  const response = await run("get_branch", target, { name });
  return branchSchema.nullable().parse(response);
}

/** The app refuses protected, default and since-changed branches. */
export async function deleteBranch(target: HistoryTarget, branch: BranchInfo) {
  await run("delete_branch", target, { name: branch.name, seenSha: branch.sha });
}

export async function listEvents(
  target: HistoryTarget,
  page: number,
): Promise<Page<HistoryEntry>> {
  const response = await run("list_events", target, { page });
  const { items, hasNext } = pageSchema(eventSchema).parse(response);
  return {
    hasNext,
    items: items.map((event) => ({
      key: event.id,
      title: `${event.actor} ${event.summary}`,
      detail: "",
      at: event.createdAt,
      badge: event.kind === "pullRequest" ? "pull request" : event.kind,
      to:
        event.pullRequest !== null
          ? { type: "pull", number: event.pullRequest }
          : event.branch !== null
            ? { type: "branch", name: event.branch }
            : undefined,
    })),
  };
}

export async function getCommit(target: HistoryTarget, sha: string) {
  return detailSchema.parse(await run("get_commit", target, { sha }));
}
