import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/atoms/badge";
import type { PullRequest } from "./types";

interface Props {
  pullRequest: PullRequest;
  prefix: string;
  onOpen: (number: number) => void;
}

export function PullRequestRow({ pullRequest, prefix, onOpen }: Props) {
  const { number, title, author, isDraft, reviewers } = pullRequest;

  return (
    <li>
      <button
        type="button"
        className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent focus-visible:bg-accent"
        onClick={() => onOpen(number)}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
            <span className="break-words">{title}</span>
            {isDraft && <Badge variant="secondary">Draft</Badge>}
          </span>
          <span className="text-xs text-muted-foreground">
            {prefix}
            {number} by {author} · updated{" "}
            {new Date(pullRequest.updatedAt).toLocaleDateString()}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {pullRequest.sourceBranch} → {pullRequest.targetBranch}
            {reviewers.length > 0 && ` · review: ${reviewers.join(", ")}`}
          </span>
        </span>
        <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" />
      </button>
    </li>
  );
}
