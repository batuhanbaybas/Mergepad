import { z } from "zod";
import type { Repository } from "@/features/repositories";

export const overviewSchema = z.object({
  open: z.number(),
  /** There are more open requests than were read. */
  more: z.boolean(),
  waiting: z
    .object({
      number: z.number(),
      title: z.string(),
      author: z.string(),
      updatedAt: z.string(),
      reason: z.enum(["reviewRequested", "changesRequested"]),
    })
    .array(),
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
