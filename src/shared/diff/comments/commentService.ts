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

export async function replyToThread(
  { provider, id, fullName }: ReviewRepository,
  number: number,
  root: string,
  body: string,
) {
  await runCommand("reply_to_thread", {
    provider,
    repositoryId: id,
    fullName,
    number,
    root,
    body,
  });
}

export async function setThreadResolved(
  { provider, id, fullName }: ReviewRepository,
  number: number,
  thread: string,
  resolved: boolean,
) {
  await runCommand("set_thread_resolved", {
    provider,
    repositoryId: id,
    fullName,
    number,
    thread,
    resolved,
  });
}
