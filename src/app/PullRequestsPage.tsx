import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import {
  RepositorySwitcher,
  useRepositorySelection,
} from "@/features/repositories";
import type { Destination } from "@/features/history";
import { RepositoryTabs } from "./RepositoryTabs";

export function PullRequestsPage() {
  const { selected, recent, open } = useRepositorySelection();
  const navigate = useNavigate();
  // Kept in the URL so that "back" returns to the same tab.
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

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8">
      {selected ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <RepositorySwitcher
              current={selected}
              recent={recent}
              onOpen={(repository) => {
                open(repository);
                void navigate({ to: "/pull-requests", search: { tab } });
              }}
            />
            <Button asChild>
              <Link to="/">
                <Plus />
                Open repository
              </Link>
            </Button>
          </div>
          <RepositoryTabs
            repository={selected}
            tab={tab}
            onTabChange={(next) =>
              void navigate({ to: "/pull-requests", search: { tab: next } })
            }
            branch={branch}
            onClearBranch={() =>
              void navigate({
                to: "/pull-requests",
                search: { tab: "commits" },
              })
            }
            onSelect={select}
          />
        </>
      ) : (
        <Button asChild className="self-start">
          <Link to="/">Choose a repository</Link>
        </Button>
      )}
    </main>
  );
}
