import { Link, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { PullRequestList } from "@/features/pull-requests";
import {
  RepositorySwitcher,
  useRepositorySelection,
} from "@/features/repositories";

export function PullRequestsPage() {
  const { selected, recent, open } = useRepositorySelection();
  const navigate = useNavigate();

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
          <h2 className="text-sm font-medium">
            {selected.provider === "github" ? "Pull" : "Merge"} requests
          </h2>
          <PullRequestList
            repository={selected}
            onOpen={(number) =>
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
