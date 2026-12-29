import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Button } from "@/components/ui/atoms/button";
import { HistoryTab, type Destination } from "@/features/history";
import { PullRequestList } from "@/features/pull-requests";
import { useRepositorySelection } from "@/features/repositories";
import { sectionTitle } from "./sections";

export function PullRequestsPage() {
  const { selected } = useRepositorySelection();
  const navigate = useNavigate();
  // Kept in the URL so that "back" returns to the same section.
  const { tab = "pulls", branch } = useSearch({ from: "/pull-requests" });

  function select(to: Destination) {
    if (to.type === "pull") {
      void navigate({
        to: "/pull-requests/$number",
        params: { number: String(to.number) },
      });
    } else if (to.type === "commit") {
      void navigate({ to: "/commits/$sha", params: { sha: to.sha } });
    } else {
      void navigate({
        to: "/pull-requests",
        search: { tab: "commits", branch: to.name },
      });
    }
  }

  if (!selected) {
    return (
      <div className="p-4">
        <Button asChild>
          <Link to="/">Choose a repository</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6">
      <h1 className="text-2xl font-semibold tracking-tight">
        {sectionTitle(tab, selected.provider)}
      </h1>
      {tab === "pulls" ? (
        <PullRequestList
          repository={selected}
          onOpen={(number) => select({ type: "pull", number })}
        />
      ) : (
        <HistoryTab
          kind={tab}
          repository={selected}
          branch={branch}
          onClearBranch={() =>
            void navigate({ to: "/pull-requests", search: { tab: "commits" } })
          }
          onSelect={select}
        />
      )}
    </div>
  );
}
