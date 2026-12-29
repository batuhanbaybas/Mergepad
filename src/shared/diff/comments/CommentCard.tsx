import { Markdown } from "@/shared/markdown/Markdown";
import type { LineComment } from "./types";

export function LineCommentCard({ comment }: { comment: LineComment }) {
  return (
    <article className="rounded-md border bg-card px-3 py-2 font-sans">
      <p className="text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">{comment.author}</span>
        {comment.createdAt &&
          ` · ${new Date(comment.createdAt).toLocaleString()}`}
      </p>
      <Markdown text={comment.body} />
    </article>
  );
}
