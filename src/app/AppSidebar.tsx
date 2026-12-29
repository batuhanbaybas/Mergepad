import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/atoms/sidebar";
import {
  SidebarRepositories,
  useRepositorySelection,
  type Repository,
} from "@/features/repositories";
import {
  activeSection,
  sectionIcons,
  sectionIds,
  sectionTitle,
} from "./sections";

export function AppSidebar({ current }: { current: Repository }) {
  const { recent, open, remove } = useRepositorySelection();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const tab = "tab" in search ? String(search.tab) : undefined;
  const active = activeSection(pathname, tab);

  // Detail screens and branch filters belong to the repository being left.
  const showList = () =>
    void navigate({ to: "/pull-requests", search: { tab: active } });

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              variant="outline"
              isActive={pathname === "/"}
              tooltip="Open repository"
            >
              <Link to="/">
                <Plus />
                <span>Open repository</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel title={current.fullName}>
            <span className="truncate">{current.fullName}</span>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {sectionIds.map((id) => {
                const Icon = sectionIcons[id];
                const title = sectionTitle(id, current.provider);
                return (
                  <SidebarMenuItem key={id}>
                    <SidebarMenuButton
                      asChild
                      isActive={active === id}
                      tooltip={title}
                    >
                      <Link to="/pull-requests" search={{ tab: id }}>
                        <Icon />
                        <span>{title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarRepositories
          current={current}
          recent={recent}
          onOpen={(repository) => {
            open(repository);
            showList();
          }}
          onRemove={(repository) => {
            const wasCurrent = repository.url === current.url;
            remove(repository);
            if (wasCurrent) showList();
          }}
        />
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
