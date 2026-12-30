import { z } from "zod";

export const lineCommentSchema = z.object({
  author: z.string(),
  avatarUrl: z.string().nullable().default(null),
  body: z.string(),
  createdAt: z.string(),
  path: z.string(),
  side: z.enum(["old", "new"]),
  line: z.number().nullable(),
  position: z.number().nullable(),
  thread: z
    .object({
      id: z.string(),
      root: z.string(),
      resolved: z.boolean().nullable(),
    })
    .nullable()
    .default(null),
});
export type LineComment = z.infer<typeof lineCommentSchema>;
export type Thread = NonNullable<LineComment["thread"]>;

export interface LineAnchor {
  path: string;
  oldPath: string;
  oldLine: number | null;
  newLine: number | null;
  position: number;
}

export interface DiffRefs {
  base: string;
  start: string;
  head: string;
}

export type CommentTarget =
  | { type: "pullRequest"; number: number; refs: DiffRefs | null }
  | { type: "commit"; sha: string };

export interface ReviewRepository {
  provider: "github" | "gitlab" | "gitlabServer";
  id: string;
  fullName: string;
}

/** Everything the diff view needs to show and write line comments. */
export interface LineReview {
  /** Provider name, so that it is clear where a comment will appear. */
  destination: string;
  comments: LineComment[];
  loadError: unknown;
  /** Unsent texts by line; a key being present means its form is open. */
  drafts: ReadonlyMap<string, string>;
  setDraft: (key: string, text: string | null) => void;
  add: (anchor: LineAnchor, body: string) => Promise<void>;
  /** Threads exist on pull requests only. */
  reply: (thread: Thread, body: string) => Promise<void>;
  setResolved: (thread: Thread, resolved: boolean) => Promise<void>;
}
