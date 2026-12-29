import { runCommand } from "@/infrastructure/tauri/command";
import {
  lineCommentSchema,
  type CommentTarget,
  type LineAnchor,
  type ReviewRepository,
} from "./types";

function args(
  { provider, id, fullName }: ReviewRepository,
  target: CommentTarget,
) {
  return { provider, repositoryId: id, fullName, target };
}

export async function listLineComments(
  repository: ReviewRepository,
  target: CommentTarget,
) {
  const response = await runCommand(
    "list_line_comments",
    args(repository, target),
  );
  return lineCommentSchema.array().parse(response);
}

export async function addLineComment(
  repository: ReviewRepository,
  target: CommentTarget,
  anchor: LineAnchor,
  body: string,
) {
  await runCommand("add_line_comment", {
    ...args(repository, target),
    anchor,
    body,
  });
}
