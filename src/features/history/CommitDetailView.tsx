import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/atoms/card";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { DiffFile } from "@/shared/diff/DiffFile";
import { errorMessage } from "@/shared/errors/commandError";
import { getCommit, type HistoryTarget } from "./historyService";

interface Props {
  repository: HistoryTarget;
  sha: string;
  load?: typeof getCommit;
}

export function CommitDetailView({ repository, sha, load = getCommit }: Props) {
  const query = useQuery({
    queryKey: ["history", repository.provider, repository.id, "commit", sha],
    queryFn: () => load(repository, sha),
  });

  if (query.isPending) return <Skeleton className="h-60 w-full" />;
  if (query.error) {
    return (
      <Card role="alert" className="items-center px-6 text-sm text-destructive">
        {errorMessage(query.error)}
      </Card>
    );
  }
  const { message, files } = query.data;
  const [title, ...body] = message.split("\n");

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold break-words">{title}</h1>
        {body.join("\n").trim() && (
          <p className="text-sm break-words whitespace-pre-wrap">
            {body.join("\n").trim()}
          </p>
        )}
        <p className="font-mono text-xs text-muted-foreground">{sha}</p>
      </header>
      <h2 className="text-sm font-medium">Changed files ({files.length})</h2>
      {files.map((file) => (
        <DiffFile key={file.path} file={file} />
      ))}
    </div>
  );
}
