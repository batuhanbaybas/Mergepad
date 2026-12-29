import { z } from "zod";

export const changedFileSchema = z.object({
  path: z.string(),
  previousPath: z.string().nullable(),
  status: z.enum(["added", "removed", "renamed", "modified"]),
  additions: z.number(),
  deletions: z.number(),
  patch: z.string().nullable(),
});
export type ChangedFile = z.infer<typeof changedFileSchema>;
