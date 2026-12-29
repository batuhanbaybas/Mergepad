import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addLineComment,
  listLineComments,
  replyToThread,
  setThreadResolved,
} from "./commentService";
import type {
  CommentTarget,
  LineComment,
  LineReview,
  ReviewRepository,
} from "./types";

const none: LineComment[] = [];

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

  async function refresh() {
    await client.invalidateQueries({ queryKey });
    if (target.type === "pullRequest") {
      // The conversation tab lists diff comments as well.
      void client.invalidateQueries({
        queryKey: ["pullRequests", provider, id, target.number],
      });
    }
  }

  function pullNumber() {
    if (target.type !== "pullRequest") throw { kind: "rejected" };
    return target.number;
  }

  return {
    destination: provider === "github" ? "GitHub" : "GitLab",
    comments: query.data ?? none,
    loadError: query.error,
    drafts,
    setDraft,
    add: async (anchor, body) => {
      await addLineComment(repository, target, anchor, body);
      await refresh();
    },
    reply: async (thread, body) => {
      await replyToThread(repository, pullNumber(), thread.root, body);
      await refresh();
    },
    setResolved: async (thread, resolved) => {
      await setThreadResolved(repository, pullNumber(), thread.id, resolved);
      await refresh();
    },
  };
}
