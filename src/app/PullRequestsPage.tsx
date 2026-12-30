import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { useAccount } from "@/features/auth";
import {
  HistoryTab,
  MergedBranch,
  type Destination,
} from "@/features/history";
import { PullRequestList } from "@/features/pull-requests";
import { useRepositorySelection } from "@/features/repositories";
import { sectionTitle } from "./sections";

export function PullRequestsPage() {
  const { selected } = useRepositorySelection();
  const navigate = useNavigate();
  const account = useAccount(selected?.provider);
  // Kept in the URL so that "back" returns to the same section.
  const search = useSearch({ from: "/pull-requests" });
  const { tab = "pulls", branch, done, number, source, head } = search;
  const page = search.page ?? 1;

  // In the address, so that "back" returns to the same page.
  function showPage(next: number) {
    void navigate({ to: "/pull-requests", search: { ...search, page: next } });
  }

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
    <div className="flex w-full flex-col gap-3 p-3">
      <h1 className="text-lg font-semibold">
        {sectionTitle(tab, selected.provider)}
      </h1>
      {done && number !== undefined && (
        <Card role="status" className="gap-2 px-3 py-2 text-sm">
          <p className="flex items-center gap-2">
            <CircleCheck className="size-4 text-green-600 dark:text-green-400" />
            {selected.provider === "github"
              ? "Pull request #"
              : "Merge request !"}
            {number} was{" "}
            {done === "merged" ? "merged" : "closed without merging"}.
          </p>
          {done === "merged" && source && head && (
            <MergedBranch
              key={number}
              repository={selected}
              name={source}
              head={head}
            />
          )}
        </Card>
      )}
      {tab === "pulls" ? (
        <PullRequestList
          repository={selected}
          me={account?.username}
          page={page}
          onPage={showPage}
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
          page={page}
          onPage={showPage}
        />
      )}
    </div>
  );
}
