import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import {
  RepositorySwitcher,
  useRepositorySelection,
} from "@/features/repositories";
import { RepositoryTabs } from "./RepositoryTabs";

export function PullRequestsPage() {
  const { selected, recent, open } = useRepositorySelection();
  const navigate = useNavigate();
  // Kept in the URL so that "back" returns to the same tab.
  const { tab = "pulls" } = useSearch({ from: "/pull-requests" });

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8">
      {selected ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <RepositorySwitcher
              current={selected}
              recent={recent}
              onOpen={open}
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
            onOpenPullRequest={(number) =>
              void navigate({
                to: "/pull-requests/$number",
                params: { number: String(number) },
              })
            }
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
