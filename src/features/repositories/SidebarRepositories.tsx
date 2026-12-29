import { X } from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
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
}

/** Recently opened repositories; one click switches. */
export function SidebarRepositories(props: Props) {
  const { current, recent, onOpen, onRemove } = props;
  const currentKey = repositoryKey(current);

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Repositories</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {recent.map((repository) => (
            <SidebarMenuItem key={repositoryKey(repository)}>
              <SidebarMenuButton
                isActive={repositoryKey(repository) === currentKey}
                tooltip={repository.fullName}
                title={repository.fullName}
                onClick={() => onOpen(repository)}
              >
                <RepositoryAvatar
                  fullName={repository.fullName}
                  className="size-4 rounded text-[10px]"
                />
                <span>{shortName(repository.fullName)}</span>
              </SidebarMenuButton>
              <SidebarMenuAction
                showOnHover
                aria-label={`Remove ${repository.fullName} from the list`}
                onClick={() => onRemove(repository)}
              >
                <X />
              </SidebarMenuAction>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
