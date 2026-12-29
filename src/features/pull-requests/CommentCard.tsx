import { Badge } from "@/components/ui/atoms/badge";
import { Card } from "@/components/ui/atoms/card";
import { Markdown } from "@/shared/markdown/Markdown";
import type { Comment } from "./types";

const verdicts = {
  approved: "Approved",
  changesRequested: "Changes requested",
} as const;

export function CommentCard({ comment }: { comment: Comment }) {
  return (
    <Card className="gap-2 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <strong className="text-foreground">{comment.author}</strong>
        <span>{new Date(comment.createdAt).toLocaleString()}</span>
        {comment.verdict && (
          <Badge
            variant={
              comment.verdict === "approved" ? "secondary" : "destructive"
            }
          >
            {verdicts[comment.verdict]}
          </Badge>
        )}
      </div>
      {comment.path && (
        <p className="font-mono text-xs break-all text-muted-foreground">
          {comment.path}
          {comment.line !== null && `:${comment.line}`}
        </p>
      )}
      {comment.body && <Markdown text={comment.body} />}
    </Card>
  );
}
