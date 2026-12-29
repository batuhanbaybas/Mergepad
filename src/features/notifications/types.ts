import { z } from "zod";
import { repositorySchema } from "@/features/repositories";

export const kinds = {
  reviewRequested: "Review requested from me",
  mentioned: "I am mentioned",
  assigned: "Assigned to me",
  changesRequested: "Changes requested",
  approved: "Approved",
  commented: "Comments and reviews",
  opened: "New pull requests",
  newCommits: "New commits",
  merged: "Merged",
  closed: "Closed",
} as const;

export type Kind = keyof typeof kinds;
export const allKinds = Object.keys(kinds) as Kind[];
const kindSchema = z.enum(allKinds as [Kind, ...Kind[]]);

export const inboxSchema = z.object({
  watches: z
    .object({
      repository: repositorySchema,
      kinds: kindSchema.array(),
      checkedAt: z.number().nullable(),
      error: z.string().nullable(),
    })
    .array(),
  entries: z
    .object({
      id: z.string(),
      repository: repositorySchema,
      read: z.boolean(),
      activity: z.object({
        kind: kindSchema,
        number: z.number(),
        title: z.string(),
        actor: z.string(),
        /** Unix seconds. */
        at: z.number(),
      }),
    })
    .array(),
});
export type Inbox = z.infer<typeof inboxSchema>;
export type Entry = Inbox["entries"][number];
export type Watch = Inbox["watches"][number];
