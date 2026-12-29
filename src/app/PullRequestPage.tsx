import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { PullRequestDetailView } from "@/features/pull-requests";
import { useRepositorySelection } from "@/features/repositories";

export function PullRequestPage() {
  const { selected } = useRepositorySelection();
  const params = useParams({ from: "/pull-requests/$number" });
  const number = Number(params.number);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link to="/pull-requests">
          <ArrowLeft />
          All pull requests
        </Link>
      </Button>
      {selected && Number.isInteger(number) && number > 0 ? (
        <PullRequestDetailView repository={selected} number={number} />
      ) : (
        <p className="text-muted-foreground">Pull request not found.</p>
      )}
    </main>
  );
}
