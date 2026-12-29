import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/atoms/dropdown-menu";
import { RepositoryAvatar, shortName } from "./RepositoryAvatar";
import { repositoryKey } from "./selectionStore";
import type { Repository } from "./types";

interface Props {
  current: Repository;
  recent: Repository[];
  onOpen: (repository: Repository) => void;
}

/** Current repository as a menu of the recent ones. */
export function RepositorySwitcher(props: Props) {
  const { current, recent, onOpen } = props;
  const currentKey = repositoryKey(current);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-auto max-w-full gap-3 self-start py-2"
        >
          <RepositoryAvatar fullName={current.fullName} className="size-8" />
          <span className="truncate text-base">{current.fullName}</span>
          <ChevronsUpDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80">
        <DropdownMenuLabel>Recent</DropdownMenuLabel>
        {recent.map((repository) => (
          <DropdownMenuItem
            key={repositoryKey(repository)}
            onSelect={() => onOpen(repository)}
          >
            <span className="min-w-0 flex-1 truncate" title={repository.fullName}>
              {shortName(repository.fullName)}
            </span>
            {repositoryKey(repository) === currentKey && <Check />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
