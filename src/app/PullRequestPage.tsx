import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { PullRequestDetailView } from "@/features/pull-requests";
import { useRepositorySelection } from "@/features/repositories";

export function PullRequestPage() {
  const { selected } = useRepositorySelection();
  const params = useParams({ from: "/pull-requests/$number" });
  const number = Number(params.number);
  const navigate = useNavigate();

  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link to="/pull-requests">
          <ArrowLeft />
          All pull requests
        </Link>
      </Button>
      {selected && Number.isInteger(number) && number > 0 ? (
        <PullRequestDetailView
          repository={selected}
          number={number}
          onEnded={({ number, result, sourceBranch, head }) =>
            // Replaced, so "back" does not return to the finished one.
            void navigate({
              to: "/pull-requests",
              search: { done: result, number, source: sourceBranch, head },
              replace: true,
            })
          }
        />
      ) : (
        <p className="text-muted-foreground">Pull request not found.</p>
      )}
    </div>
  );
}
