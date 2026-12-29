import { useEffect, useRef } from "react";
import { CommentBody } from "@/shared/comments/CommentBody";
import { sameComment } from "./orderComments";
import type { LineComment } from "./types";
import type { Focus } from "./useCommentNav";

interface Props {
  comment: LineComment;
  focus?: Focus | null;
  reply?: boolean;
}

export function LineCommentCard({ comment, focus, reply }: Props) {
  const ref = useRef<HTMLElement>(null);
  const focused = sameComment(focus?.comment, comment);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView?.({ block: "center" });
  }, [focus, focused]);

  return (
    <article
      ref={ref}
      aria-current={focused}
      className={`px-4 py-3 ${reply ? "border-t bg-background" : ""} aria-[current=true]:bg-accent aria-[current=true]:shadow-[inset_3px_0_0_var(--primary)]`}
    >
      <CommentBody
        author={comment.author}
        avatarUrl={comment.avatarUrl}
        createdAt={comment.createdAt}
        body={comment.body}
        reply={reply}
      />
    </article>
  );
}
