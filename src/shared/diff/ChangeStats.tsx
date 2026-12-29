import { MessageSquare } from "lucide-react";
import type { ChangedFile } from "./changedFile";

interface Props {
  files: ChangedFile[];
  comments: number;
  onShowComments: () => void;
}

/** Size of a change and, when there are any, a way to its comments. */
export function ChangeStats({ files, comments, onShowComments }: Props) {
  const total = (key: "additions" | "deletions") =>
    files.reduce((sum, file) => sum + file[key], 0);

  return (
    <>
      <span>
        {files.length} {files.length === 1 ? "file" : "files"}{" "}
        <span className="text-green-600 dark:text-green-400">
          +{total("additions")}
        </span>{" "}
        <span className="text-destructive">−{total("deletions")}</span>
      </span>
      {comments > 0 && (
        <button
          type="button"
          className="flex cursor-pointer items-center gap-1 rounded-full bg-primary px-2 py-0.5 font-semibold text-primary-foreground"
          onClick={onShowComments}
        >
          <MessageSquare className="size-3" />
          {comments} {comments === 1 ? "comment" : "comments"}
        </button>
      )}
    </>
  );
}
