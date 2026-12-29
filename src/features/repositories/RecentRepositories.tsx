import { X } from "lucide-react";
import { RepositoryAvatar, ownerName, shortName } from "./RepositoryAvatar";
import { repositoryKey } from "./selectionStore";
import type { Repository } from "./types";

interface Props {
  repositories: Repository[];
  onOpen: (repository: Repository) => void;
  onRemove: (repository: Repository) => void;
}

export function RecentRepositories({ repositories, onOpen, onRemove }: Props) {
  if (repositories.length === 0) return null;

  return (
    <nav aria-label="Recent repositories" className="flex flex-col gap-2">
      <h2 className="text-sm font-medium">Jump back in</h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-2">
        {repositories.map((repository) => (
          <li key={repositoryKey(repository)} className="relative">
            <button
              type="button"
              onClick={() => onOpen(repository)}
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 pr-10 text-left transition-colors hover:border-primary hover:bg-accent focus-visible:border-primary"
            >
              <RepositoryAvatar fullName={repository.fullName} />
              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {shortName(repository.fullName)}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {ownerName(repository.fullName)} ·{" "}
                  {repository.provider === "github" ? "GitHub" : "GitLab"}
                </span>
              </span>
            </button>
            <button
              type="button"
              aria-label={`Remove ${repository.fullName} from recent`}
              title="Remove from recent"
              onClick={() => onRemove(repository)}
              className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
