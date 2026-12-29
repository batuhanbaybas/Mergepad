import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { addLineComment, listLineComments } from "./commentService";
import type { CommentTarget, LineReview, ReviewRepository } from "./types";

export function useLineReview(
  repository: ReviewRepository,
  target: CommentTarget,
): LineReview {
  const { provider, id } = repository;
  const key = target.type === "commit" ? target.sha : target.number;
  const queryKey = ["comments", provider, id, target.type, key];
  const client = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: () => listLineComments(repository, target),
  });
  const [drafts, setDrafts] = useState<ReadonlyMap<string, string>>(new Map());

  function setDraft(line: string, text: string | null) {
    setDrafts((current) => {
      const next = new Map(current);
      if (text === null) next.delete(line);
      else next.set(line, text);
      return next;
    });
  }

  return {
    destination: provider === "github" ? "GitHub" : "GitLab",
    comments: query.data ?? [],
    loadError: query.error,
    drafts,
    setDraft,
    add: async (anchor, body) => {
      await addLineComment(repository, target, anchor, body);
      await client.invalidateQueries({ queryKey });
      if (target.type === "pullRequest") {
        // The conversation tab lists diff comments as well.
        void client.invalidateQueries({
          queryKey: ["pullRequests", provider, id, target.number],
        });
      }
    },
  };
}
