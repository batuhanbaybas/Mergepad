import { X } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { BranchList } from "./BranchList";
import { HistoryList } from "./HistoryList";
import {
  listCommits,
  listEvents,
  type Destination,
  type HistoryTarget,
} from "./historyService";

interface Props {
  kind: "commits" | "branches" | "events";
  repository: HistoryTarget;
  /** Shows the commits of this branch instead of the default one. */
  branch?: string;
  onClearBranch: () => void;
  onSelect: (to: Destination) => void;
  page: number;
  onPage: (page: number) => void;
}

export function HistoryTab(props: Props) {
  const { kind, repository, branch, onClearBranch, onSelect } = props;
  const { page, onPage } = props;
  const key = ["history", repository.provider, repository.id, kind];
  const sources = {
    commits: {
      note: branch ? "Newest first" : "Newest first, on the default branch",
      load: (page: number) => listCommits(repository, page, branch),
    },
    events: {
      note: "The provider may report events with a delay",
      load: (page: number) => listEvents(repository, page),
    },
  };

  return (
    <div className="flex flex-col gap-3">
      {kind === "commits" && branch && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="self-start"
          aria-label={`Stop filtering by ${branch}`}
          onClick={onClearBranch}
        >
          Branch: {branch}
          <X />
        </Button>
      )}
      {kind === "branches" ? (
        <BranchList
          queryKey={key}
          repository={repository}
          page={page}
          onPage={onPage}
          onOpen={(name) => onSelect({ type: "branch", name })}
        />
      ) : (
        <HistoryList
          queryKey={kind === "commits" ? [...key, branch ?? ""] : key}
          {...sources[kind]}
          page={page}
          onPage={onPage}
          onSelect={onSelect}
        />
      )}
    </div>
  );
}
