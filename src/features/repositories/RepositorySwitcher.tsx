import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/atoms/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/atoms/sidebar";
import { RepositoryAvatar, shortName } from "./RepositoryAvatar";
import { repositoryKey } from "./selectionStore";
import type { Repository } from "./types";

interface Props {
  current: Repository;
  recent: Repository[];
  onOpen: (repository: Repository) => void;
  onRemove: (repository: Repository) => void;
  onBrowse: () => void;
}

/** "owner · GitHub": what tells two repositories of one name apart. */
function origin({ fullName, provider }: Repository) {
  const owner = fullName.slice(0, fullName.lastIndexOf("/"));
  const host = provider === "github" ? "GitHub" : "GitLab";
  return `${owner} · ${host}`;
}

function Identity({ repository }: { repository: Repository }) {
  return (
    <>
      <RepositoryAvatar
        fullName={repository.fullName}
        className="size-8 shrink-0 rounded-md text-xs"
      />
      <span className="grid min-w-0 flex-1 text-left leading-tight">
        <span className="truncate text-sm font-semibold">
          {shortName(repository.fullName)}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {origin(repository)}
        </span>
      </span>
    </>
  );
}

/** The repository on screen, and the way to any other one. */
export function RepositorySwitcher(props: Props) {
  const { current, recent, onOpen, onRemove, onBrowse } = props;
  const currentKey = repositoryKey(current);

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              variant="outline"
              title={current.fullName}
              aria-label={`Repository ${current.fullName}. Switch`}
            >
              <Identity repository={current} />
              <ChevronsUpDown className="ml-auto text-muted-foreground" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-72">
            <DropdownMenuLabel>Recent repositories</DropdownMenuLabel>
            {recent.map((repository) => {
              const key = repositoryKey(repository);
              return (
                <div key={key} className="flex items-center gap-1">
                  <DropdownMenuItem
                    className="min-w-0 flex-1"
                    title={repository.fullName}
                    onSelect={() => onOpen(repository)}
                  >
                    <Identity repository={repository} />
                    {key === currentKey && <Check aria-label="Open now" />}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    aria-label={`Remove ${repository.fullName} from the list`}
                    className="text-muted-foreground"
                    onSelect={() => onRemove(repository)}
                  >
                    <X />
                  </DropdownMenuItem>
                </div>
              );
            })}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onBrowse}>
              <Plus />
              Open another repository
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
