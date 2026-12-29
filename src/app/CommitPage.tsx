import { useParams, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { CommitDetailView } from "@/features/history";
import { useRepositorySelection } from "@/features/repositories";

export function CommitPage() {
  const { selected } = useRepositorySelection();
  const { sha } = useParams({ from: "/commits/$sha" });
  const router = useRouter();

  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="self-start"
        onClick={() => router.history.back()}
      >
        <ArrowLeft />
        Back
      </Button>
      {selected ? (
        <CommitDetailView repository={selected} sha={sha} />
      ) : (
        <p className="text-muted-foreground">Commit not found.</p>
      )}
    </div>
  );
}
