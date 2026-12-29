import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Bell, Settings } from "lucide-react";
import { useInbox } from "@/features/notifications";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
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
  const { unread } = useInbox();
  const apart = pathname === "/notifications" || pathname === "/settings";
  const active = apart ? undefined : activeSection(pathname, tab);

  // Detail screens and branch filters belong to the repository being left.
  const showList = () =>
    void navigate({ to: "/pull-requests", search: { tab: active ?? "pulls" } });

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
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={pathname === "/notifications"}
              tooltip={
                unread > 0 ? `Notifications (${unread} unread)` : "Notifications"
              }
            >
              <Link to="/notifications">
                <span className="relative flex">
                  <Bell className="size-4" />
                  {/* The count is hidden when the sidebar is narrow. */}
                  {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 hidden size-2 rounded-full bg-blue-500 group-data-[collapsible=icon]:block" />
                  )}
                </span>
                <span>Notifications</span>
              </Link>
            </SidebarMenuButton>
            {unread > 0 && (
              <SidebarMenuBadge
                aria-label={`${unread} unread notifications`}
                className="rounded-full bg-blue-600 px-1.5 text-white peer-hover/menu-button:text-white peer-data-[active=true]/menu-button:text-white"
              >
                {unread > 99 ? "99+" : unread}
              </SidebarMenuBadge>
            )}
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={pathname === "/settings"}
              tooltip="Settings"
            >
              <Link to="/settings">
                <Settings />
                <span>Settings</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <p className="px-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
          Mergepad v{version}
        </p>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
