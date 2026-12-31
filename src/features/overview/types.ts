import { z } from "zod";
import type { Repository } from "@/features/repositories";

/** What is shown about an open request. */
const requestSchema = z.object({
  number: z.number(),
  title: z.string(),
  author: z.string(),
  avatarUrl: z.string().nullable(),
  updatedAt: z.string(),
  sourceBranch: z.string(),
  targetBranch: z.string(),
  isDraft: z.boolean(),
});
export type OpenRequest = z.infer<typeof requestSchema>;

export const overviewSchema = z.object({
  open: z.number(),
  /** There are more open requests than were read. */
  more: z.boolean(),
  waiting: requestSchema
    .extend({ reason: z.enum(["reviewRequested", "changesRequested"]) })
    .array(),
  /** Open requests that ask nothing of the user. */
  others: requestSchema.extend({ mine: z.boolean() }).array(),
  /** Own requests whose reviews were not looked up. */
  unchecked: z.number(),
});
export type Overview = z.infer<typeof overviewSchema>;

/** An unread mention, as the inbox recorded it. */
export interface Mention {
  id: string;
  repository: Repository;
  number: number;
  title: string;
  actor: string;
  /** Unix seconds. */
  at: number;
}

/** One repository to summarise. */
export interface Target {
  repository: Repository;
  /** Mentions are known only for repositories that notify. */
  watched: boolean;
}
