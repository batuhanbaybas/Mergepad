import { useState } from "react";
import { CommentForm } from "@/shared/diff/comments/CommentForm";
import { Button } from "@/components/ui/atoms/button";
import { CommentCard } from "./CommentCard";
import type { Comment } from "./types";

interface Props {
  comments: Comment[];
  destination: string;
  /** Unsent text, kept by the parent across tab switches. */
  draft: string | null;
  onDraft: (text: string | null) => void;
  onSend: (body: string) => Promise<void>;
}

/** The pull request's comments, and a way to answer in the conversation. */
export function Conversation(props: Props) {
  const { comments, destination, draft, onDraft, onSend } = props;
  // A new form per sent comment, so that its sending state starts over.
  const [sent, setSent] = useState(0);

  return (
    <>
      {comments.length === 0 && (
        <p className="text-sm text-muted-foreground">No comments yet.</p>
      )}
      {comments.map((comment, index) => (
        <CommentCard key={index} comment={comment} />
      ))}
      {draft === null ? (
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => onDraft("")}>
          Add a comment
        </Button>
      ) : (
        <CommentForm
          key={sent}
          destination={destination}
          placeholder="Reply in the conversation…"
          text={draft}
          onChange={onDraft}
          onCancel={() => onDraft(null)}
          onSubmit={async () => {
            await onSend(draft);
            onDraft(null);
            setSent(sent + 1);
          }}
        />
      )}
    </>
  );
}
