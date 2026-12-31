import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/atoms/badge";
import { BranchRoute } from "@/shared/branches/BranchRoute";
import { RelativeTime } from "@/shared/format/RelativeTime";
import type { PullRequest } from "./types";

interface Props {
  pullRequest: PullRequest;
  prefix: string;
  /** The signed-in username, to point out what concerns them. */
  me?: string;
  onOpen: (number: number) => void;
}

export function PullRequestRow({ pullRequest, prefix, me, onOpen }: Props) {
  const { number, title, author, isDraft, reviewers } = pullRequest;

  const awaitsMe = me !== undefined && reviewers.includes(me);

  return (
    <li>
      <button
        type="button"
        className={`flex w-full items-start gap-3 border-l-2 px-4 py-3 text-left transition-colors hover:bg-accent focus-visible:bg-accent ${awaitsMe ? "border-l-amber-500" : "border-l-transparent"}`}
        onClick={() => onOpen(number)}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
            <span className="break-words">{title}</span>
            {isDraft && <Badge variant="secondary">Draft</Badge>}
            {awaitsMe && (
              <Badge className="bg-amber-500 text-black">
                Your review requested
              </Badge>
            )}
            {me === author && <Badge variant="outline">Yours</Badge>}
          </span>
          <span className="text-xs text-muted-foreground">
            {prefix}
            {number} by {author} · updated{" "}
            <RelativeTime value={pullRequest.updatedAt} />
          </span>
          <BranchRoute
            source={pullRequest.sourceBranch}
            target={pullRequest.targetBranch}
          />
          {reviewers.length > 0 && (
            <span className="truncate text-xs text-muted-foreground">
              review: {reviewers.join(", ")}
            </span>
          )}
        </span>
        <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" />
      </button>
    </li>
  );
}
