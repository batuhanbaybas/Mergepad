import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/atoms/badge";
import { cn } from "@/shared/lib/utils";
import { RepositoryAvatar, shortName } from "./RepositoryAvatar";
import type { Repository } from "./types";

interface Props {
  repository: Repository;
  current: boolean;
  onOpen: () => void;
}

/** One click opens the repository; there is no separate confirm step. */
export function RepositoryRow({ repository, current, onOpen }: Props) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        aria-current={current || undefined}
        className={cn(
          "group flex w-full cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary hover:bg-accent focus-visible:border-primary",
          current && "border-primary bg-accent",
        )}
      >
        <RepositoryAvatar fullName={repository.fullName} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-medium">
              {shortName(repository.fullName)}
            </span>
            <Badge variant="outline" className="text-muted-foreground">
              {repository.isPrivate ? "Private" : "Public"}
            </Badge>
            {current && <Badge>Last opened</Badge>}
          </span>
          <span className="block truncate text-sm text-muted-foreground">
            {repository.description ?? "No description"}
          </span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-foreground" />
      </button>
    </li>
  );
}
