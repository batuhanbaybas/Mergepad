import { ArrowRight, GitBranch } from "lucide-react";
import { Badge } from "@/components/ui/atoms/badge";
import { RepositoryAvatar } from "@/features/repositories";
import { RelativeTime } from "@/shared/format/RelativeTime";
import { toneOf } from "@/shared/format/tone";
import { reference, type Row } from "./items";

/** Where a request is from, what it is, and who opened it. */
export function RequestInfo({ row }: { row: Row }) {
  const { repository, request, mention } = row;
  const { fullName, provider } = repository;
  const github = provider === "github";

  return (
    <span className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
        <span className="flex min-w-0 items-center gap-1.5 font-medium text-foreground">
          <RepositoryAvatar
            fullName={fullName}
            className={`size-4 rounded text-[10px] ${toneOf(fullName)}`}
          />
          <span className="truncate">{fullName}</span>
        </span>
        <span>
          {github ? "GitHub · PR" : "GitLab · MR"}{" "}
          {reference(repository, row.number)}
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
        <span className="line-clamp-2 break-words">{row.title}</span>
        {request?.isDraft && <Badge variant="secondary">Draft</Badge>}
        {row.mine && <Badge variant="outline">Yours</Badge>}
      </span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {request && (
          <span>
            Opened by{" "}
            <strong className="font-medium text-foreground">
              {request.author}
            </strong>
          </span>
        )}
        {mention?.actor && <span>{mention.actor} mentioned you</span>}
        {request && (
          <span className="flex min-w-0 items-center gap-1">
            <GitBranch className="size-3 shrink-0" />
            <span className="max-w-48 truncate" title={request.sourceBranch}>
              {request.sourceBranch}
            </span>
            <ArrowRight className="size-3 shrink-0" />
            <span className="max-w-32 truncate" title={request.targetBranch}>
              {request.targetBranch}
            </span>
          </span>
        )}
        <span>
          {mention ? "" : "Updated "}
          <RelativeTime value={row.at} />
        </span>
      </span>
    </span>
  );
}
