import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/atoms/sidebar";
import {
  RepositorySwitcher,
  useRepositorySelection,
  type Repository,
} from "@/features/repositories";
import {
  activeSection,
  sectionIcons,
  sectionIds,
  sectionTitle,
} from "./sections";
// The version the desktop app is built with.
import { version } from "../../src-tauri/tauri.conf.json";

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
        <RepositorySwitcher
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
          onBrowse={() => void navigate({ to: "/" })}
        />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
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
      </SidebarContent>
      <SidebarFooter className="group-data-[collapsible=icon]:hidden">
        <p className="px-2 text-xs text-muted-foreground">Mergepad v{version}</p>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
