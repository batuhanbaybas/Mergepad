import { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { errorMessage } from "@/shared/errors/commandError";
import { LineCommentCard } from "./CommentCard";
import { CommentForm } from "./CommentForm";
import { sameComment } from "./orderComments";
import type { LineComment, LineReview, Thread } from "./types";
import type { Focus } from "./useCommentNav";

/** Comments of one conversation together; unthreaded ones go by line. */
export function groupThreads(comments: LineComment[]): LineComment[][] {
  const groups = new Map<string, LineComment[]>();
  for (const comment of comments) {
    const key =
      comment.thread?.root ??
      `${comment.path}:${comment.side}:${comment.line}:${comment.position}`;
    groups.set(key, [...(groups.get(key) ?? []), comment]);
  }
  return [...groups.values()];
}

interface Props {
  comments: LineComment[];
  review: LineReview;
  focus?: Focus | null;
  onReplyOnLine?: () => void;
  /** "R11" or "L11": the new or old side of the diff. */
  line?: string;
}

export function CommentThread(props: Props) {
  const { comments, review, focus, onReplyOnLine } = props;
  const thread = comments[0].thread;
  const key = `reply:${thread?.root}`;
  const text = review.drafts.get(key);
  // A settled conversation starts folded away.
  const [collapsed, setCollapsed] = useState(thread?.resolved === true);
  // Being sent to one of its comments opens it.
  useEffect(() => {
    if (comments.some((c) => sameComment(focus?.comment, c))) {
      setCollapsed(false);
    }
    // Only a new jump may reopen it, not a reload of the comments.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const { side, line: number } = comments[0];
  const line =
    props.line ?? (number && `${side === "old" ? "L" : "R"}${number}`);

  async function resolve(target: Thread) {
    setResolving(true);
    setError(null);
    try {
      await review.setResolved(target, !target.resolved);
      setCollapsed(!target.resolved);
    } catch (failure) {
      setError(failure);
    }
    setResolving(false);
  }

  const canReply = (thread || onReplyOnLine) && text === undefined;

  const Chevron = collapsed ? ChevronRight : ChevronDown;

  return (
    <div className="overflow-hidden rounded-lg border bg-card font-sans">
      <button
        type="button"
        aria-expanded={!collapsed}
        className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-xs text-muted-foreground hover:bg-accent"
        onClick={() => setCollapsed(!collapsed)}
      >
        <Chevron className="size-4 shrink-0" />
        <span className="flex-1">
          {line ? "Comment on line " : "Outdated comment"}
          {line && <span className="font-semibold text-foreground">{line}</span>}
        </span>
        {thread?.resolved && (
          <span className="flex items-center gap-1">
            <Check className="size-3.5 text-green-600 dark:text-green-400" />
            Resolved
          </span>
        )}
        {collapsed && (
          <span>
            {comments.length} {comments.length === 1 ? "comment" : "comments"}
          </span>
        )}
      </button>
      {!collapsed && (
        <>
          {comments.map((comment, index) => (
            <div key={index} className={index === 0 ? "border-t" : ""}>
              <LineCommentCard comment={comment} focus={focus} reply={index > 0} />
            </div>
          ))}
      <div className="flex flex-col gap-2 border-t p-3">
        {thread && text !== undefined && (
          <CommentForm
            destination={review.destination}
            submitLabel={`Reply on ${review.destination}`}
            placeholder="Write a reply…"
            text={text}
            onChange={(next) => review.setDraft(key, next)}
            onCancel={() => review.setDraft(key, null)}
            onSubmit={async () => {
              await review.reply(thread, text);
              review.setDraft(key, null);
            }}
          />
        )}
        <div className="flex items-center gap-2">
          {canReply && (
            <button
              type="button"
              className="flex min-w-0 flex-1 cursor-text items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-left text-sm text-muted-foreground hover:border-ring"
              onClick={() =>
                thread ? review.setDraft(key, "") : onReplyOnLine?.()
              }
            >
              Write a reply
            </button>
          )}
          {thread && thread.resolved !== null && (
            <Button type="button" variant="outline" size="sm" className="ml-auto" disabled={resolving} onClick={() => void resolve(thread)}>
              <Check />
              {thread.resolved ? "Unresolve" : "Resolve"}
            </Button>
          )}
        </div>
        {error != null && (
          <p role="alert" className="text-xs text-destructive">
            {errorMessage(error)}
          </p>
        )}
      </div>
        </>
      )}
    </div>
  );
}
