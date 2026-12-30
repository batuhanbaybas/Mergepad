import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/atoms/card";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { ChangeStats } from "@/shared/diff/ChangeStats";
import { useLineReview } from "@/shared/diff/comments/useLineReview";
import { DiffViewer } from "@/shared/diff/DiffViewer";
import { errorMessage } from "@/shared/errors/commandError";
import { CommitMeta } from "./CommitMeta";
import { getCommit, type HistoryTarget } from "./historyService";

interface Props {
  repository: HistoryTarget;
  sha: string;
  load?: typeof getCommit;
}

export function CommitDetailView({ repository, sha, load = getCommit }: Props) {
  const query = useQuery({
    queryKey: ["history", repository.provider, repository.id, "commit", sha],
    queryFn: () => load(repository, sha),
  });

  const review = useLineReview(repository, { type: "commit", sha });

  const [showComments, setShowComments] = useState(0);

  if (query.isPending) return <Skeleton className="h-60 w-full" />;
  if (query.error) {
    return (
      <Card role="alert" className="items-center px-6 text-sm text-destructive">
        {errorMessage(query.error)}
      </Card>
    );
  }
  const { message, files, author, avatarUrl, committedAt } = query.data;
  const [title, ...body] = message.split("\n");

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h1 className="text-lg font-semibold break-words">{title}</h1>
          <CommitMeta
            sha={sha}
            author={author}
            avatarUrl={avatarUrl}
            committedAt={committedAt}
          >
            <ChangeStats
              files={files}
              comments={review.comments.length}
              onShowComments={() => setShowComments((count) => count + 1)}
            />
          </CommitMeta>
        </div>
        {body.join("\n").trim() && (
          <p className="max-h-20 overflow-y-auto text-sm break-words whitespace-pre-wrap">
            {body.join("\n").trim()}
          </p>
        )}
      </header>
      <DiffViewer
        files={files}
        review={review}
        showComments={showComments}
      />
    </div>
  );
}
