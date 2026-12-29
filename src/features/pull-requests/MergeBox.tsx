import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { errorMessage } from "@/shared/errors/commandError";
import type { Page } from "@/shared/pagination/page";
import { MergeConfirm } from "./MergeConfirm";
import { mergeService, type MergeMethod } from "./mergeService";
import { checksSummary, mergeabilitySummary } from "./mergeSummary";
import { StatusIcon } from "./StatusIcon";
import type {
  PullRequest,
  PullRequestDetail,
  RepositoryTarget,
} from "./types";

interface Props {
  repository: RepositoryTarget;
  detail: PullRequestDetail;
  service?: typeof mergeService;
  onEnded?: (outcome: Outcome) => void;
}

export interface Outcome {
  number: number;
  result: "merged" | "closed";
  sourceBranch: string;
  head: string;
}

const stateTones = {
  success: "good",
  failure: "bad",
  pending: "waiting",
  neutral: "neutral",
} as const;

/** Checks, conflicts, and the two ways to end an open pull request. */
export function MergeBox(props: Props) {
  const { repository, detail, service = mergeService } = props;
  const { summary, state, diffRefs } = detail;
  const { provider, id } = repository;
  const head = diffRefs?.head;
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<"merge" | "close" | null>(null);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["pullRequests", provider, id, summary.number, "status", head],
    queryFn: () => service.status(repository, summary.number, head ?? ""),
    enabled: state === "open" && head !== undefined,
    // Follows running checks without the user asking.
    refetchInterval: ({ state: { data } }) =>
      data &&
      (data.mergeability === "checking" ||
        data.checks.some((check) => check.state === "pending"))
        ? 15_000
        : false,
  });

  if (state !== "open") {
    return (
      <Card role="status" className="shrink-0 px-3 py-2 text-sm font-medium">
        {state === "merged" ? "Merged" : "Closed without merging"}
      </Card>
    );
  }

  const status = query.data;
  const checks = status && checksSummary(status.checks);
  const merge = status && mergeabilitySummary[status.mergeability];
  const mergeable =
    status !== undefined &&
    head !== undefined &&
    !["conflicts", "blocked", "draft"].includes(status.mergeability);
  const Chevron = open ? ChevronDown : ChevronRight;

  async function confirm(method: MergeMethod) {
    if (action === "close") await service.close(repository, summary.number);
    else await service.merge(repository, summary.number, head ?? "", method);
    // It is no longer open: leave the list without it, then reload the rest.
    client.setQueriesData<Page<PullRequest>>(
      { queryKey: ["pullRequests", provider, id, "list"] },
      (page) =>
        page && {
          ...page,
          items: page.items.filter((item) => item.number !== summary.number),
        },
    );
    const result = action === "close" ? "closed" : "merged";
    setAction(null);
    const { number, sourceBranch } = summary;
    props.onEnded?.({ number, result, sourceBranch, head: head ?? "" });
    await client.invalidateQueries({ queryKey: ["pullRequests", provider, id] });
  }

  return (
    <Card className="shrink-0 gap-0 overflow-hidden py-0">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <button
          type="button"
          aria-expanded={open}
          className="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 text-left text-sm"
          disabled={!status}
          onClick={() => setOpen(!open)}
        >
          <Chevron className="size-4 shrink-0 text-muted-foreground" />
          {checks && merge ? (
            [checks, merge].map((item) => (
              <span key={item.text} className="flex items-center gap-1.5">
                <StatusIcon tone={item.tone} />
                {item.text}
              </span>
            ))
          ) : (
            <span className="text-muted-foreground">
              {query.error
                ? `Status unavailable. ${errorMessage(query.error)}`
                : "Loading checks…"}
            </span>
          )}
        </button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={action !== null}
          onClick={() => setAction("close")}
        >
          Close
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={!mergeable || action !== null}
          onClick={() => setAction("merge")}
        >
          Merge
        </Button>
      </div>
      {open && status && (
        <ul className="max-h-40 divide-y overflow-y-auto border-t text-sm">
          {status.checks.length === 0 && (
            <li className="px-3 py-2 text-muted-foreground">
              No checks ran on the latest commit.
            </li>
          )}
          {status.checks.map((check, index) => (
            <li key={index} className="flex items-center gap-2 px-3 py-2">
              <StatusIcon tone={stateTones[check.state]} />
              <span className="font-medium">{check.name}</span>
              <span className="min-w-0 truncate text-muted-foreground">
                {check.detail}
              </span>
            </li>
          ))}
        </ul>
      )}
      {action && (
        <MergeConfirm
          action={action}
          provider={provider}
          target={summary.targetBranch}
          checksFailing={checks?.tone === "bad"}
          onConfirm={confirm}
          onCancel={() => setAction(null)}
        />
      )}
    </Card>
  );
}
