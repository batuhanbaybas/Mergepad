import { X } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { HistoryList } from "./HistoryList";
import {
  listBranches,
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
}

export function HistoryTab(props: Props) {
  const { kind, repository, branch, onClearBranch, onSelect } = props;
  const key = ["history", repository.provider, repository.id, kind];
  const sources = {
    commits: {
      note: branch
        ? "Latest 50 commits"
        : "Latest 50 commits on the default branch",
      load: () => listCommits(repository, branch),
    },
    branches: {
      note: "All branches",
      load: () => listBranches(repository),
    },
    events: {
      note: "Latest 50 events. The provider may report them with a delay",
      load: () => listEvents(repository),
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
      <HistoryList
        queryKey={kind === "commits" ? [...key, branch ?? ""] : key}
        {...sources[kind]}
        onSelect={onSelect}
      />
    </div>
  );
}
