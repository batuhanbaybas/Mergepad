import { z } from "zod";

export const providerSchema = z.enum(["github", "gitlab", "gitlabServer"]);
export type Provider = z.infer<typeof providerSchema>;

export const repositorySchema = z.object({
  provider: providerSchema,
  host: z.string(),
  id: z.string(),
  fullName: z.string(),
  url: z.string(),
  isPrivate: z.boolean(),
  description: z.string().nullable(),
});
export type Repository = z.infer<typeof repositorySchema>;
