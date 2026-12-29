import { Badge } from "@/components/ui/atoms/badge";
import { Card } from "@/components/ui/atoms/card";
import { CommentBody } from "@/shared/comments/CommentBody";
import type { Comment } from "./types";

const verdicts = {
  approved: "Approved",
  changesRequested: "Requested changes",
};

export function CommentCard({ comment }: { comment: Comment }) {
  const { author, avatarUrl, body, createdAt, path, line, verdict } = comment;

  return (
    <Card className="shrink-0 gap-0 px-3 py-3">
      <CommentBody
        author={author}
        avatarUrl={avatarUrl}
        createdAt={createdAt}
        body={body}
      >
        {verdict && <Badge variant="secondary">{verdicts[verdict]}</Badge>}
        {path && (
          <span className="font-mono text-xs break-all text-muted-foreground">
            {path}
            {line !== null && `:${line}`}
          </span>
        )}
      </CommentBody>
    </Card>
  );
}
