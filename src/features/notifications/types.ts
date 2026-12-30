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
  pushed: "Pushes to any branch",
  merged: "Merged",
  closed: "Closed",
} as const;

export type Kind = keyof typeof kinds;

/** What one notification is, in a word or two. */
export const kindLabels: Record<Kind, string> = {
  reviewRequested: "Review requested",
  mentioned: "Mention",
  assigned: "Assigned",
  changesRequested: "Changes requested",
  approved: "Approved",
  commented: "Comment",
  opened: "New pull request",
  newCommits: "New commits",
  pushed: "Push",
  merged: "Merged",
  closed: "Closed",
};
export const allKinds = Object.keys(kinds) as Kind[];

/** How the settings screen sorts the kinds. Every kind is in one group. */
export const kindGroups: { title: string; kinds: Kind[] }[] = [
  {
    title: "Needs you",
    kinds: ["reviewRequested", "mentioned", "assigned", "changesRequested"],
  },
  {
    title: "Pull requests",
    kinds: ["opened", "commented", "approved", "merged", "closed"],
  },
  { title: "Code", kinds: ["newCommits", "pushed"] },
];
const kindSchema = z.enum(allKinds as [Kind, ...Kind[]]);

export const inboxSchema = z.object({
  watches: z
    .object({
      repository: repositorySchema,
      kinds: kindSchema.array(),
      includeOwn: z.boolean(),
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
        /** Set for a push, whose `number` is 0. */
        branch: z.string().nullable(),
      }),
    })
    .array(),
});
export type Inbox = z.infer<typeof inboxSchema>;
export type Entry = Inbox["entries"][number];
export type Watch = Inbox["watches"][number];
