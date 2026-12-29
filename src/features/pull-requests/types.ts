import { z } from "zod";

export const pullRequestSchema = z.object({
  number: z.number(),
  title: z.string(),
  url: z.url({ protocol: /^https?$/ }),
  author: z.string(),
  isDraft: z.boolean(),
  updatedAt: z.string(),
  sourceBranch: z.string(),
  targetBranch: z.string(),
  reviewers: z.string().array(),
});
export type PullRequest = z.infer<typeof pullRequestSchema>;

export const detailSchema = z.object({
  summary: pullRequestSchema,
  description: z.string(),
  files: z
    .object({
      path: z.string(),
      previousPath: z.string().nullable(),
      status: z.enum(["added", "removed", "renamed", "modified"]),
      additions: z.number(),
      deletions: z.number(),
      patch: z.string().nullable(),
    })
    .array(),
  comments: z
    .object({
      author: z.string(),
      body: z.string(),
      createdAt: z.string(),
      path: z.string().nullable(),
      line: z.number().nullable(),
      verdict: z.enum(["approved", "changesRequested"]).nullable(),
    })
    .array(),
});
export type PullRequestDetail = z.infer<typeof detailSchema>;
export type ChangedFile = PullRequestDetail["files"][number];
export type Comment = PullRequestDetail["comments"][number];

export interface RepositoryTarget {
  provider: "github" | "gitlab";
  id: string;
  fullName: string;
}
