import { z } from "zod";
import { changedFileSchema } from "@/shared/diff/changedFile";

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
  state: z.enum(["open", "merged", "closed"]).default("open"),
  description: z.string(),
  files: changedFileSchema.array(),
  diffRefs: z
    .object({ base: z.string(), start: z.string(), head: z.string() })
    .nullable(),
  comments: z
    .object({
      author: z.string(),
      avatarUrl: z.string().nullable().default(null),
      body: z.string(),
      createdAt: z.string(),
      path: z.string().nullable(),
      line: z.number().nullable(),
      verdict: z.enum(["approved", "changesRequested"]).nullable(),
    })
    .array(),
});
export type PullRequestDetail = z.infer<typeof detailSchema>;
export type Comment = PullRequestDetail["comments"][number];

export interface RepositoryTarget {
  provider: "github" | "gitlab" | "gitlabServer";
  id: string;
  fullName: string;
}
