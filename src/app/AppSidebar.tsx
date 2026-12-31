import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Bell, LayoutDashboard, Settings } from "lucide-react";
import { useInbox } from "@/features/notifications";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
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
// The app's one version number; the desktop build reads the same file.
import { version } from "../../package.json";

export function AppSidebar({ current }: { current: Repository }) {
  const { recent, open, remove } = useRepositorySelection();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const tab = "tab" in search ? String(search.tab) : undefined;
  const { unread } = useInbox();
  const apart = ["/notifications", "/overview", "/settings"].includes(pathname);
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
      <SidebarContent className="gap-0">
        {/* First, because it is what must not be missed. */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  size="lg"
                  isActive={pathname === "/notifications"}
                  tooltip={
                    unread > 0
                      ? `Notifications (${unread} unread)`
                      : "Notifications"
                  }
                  className={unread > 0 ? "bg-blue-600/10" : ""}
                >
                  <Link to="/notifications">
                    <span className="relative flex size-8 shrink-0 items-center justify-center">
                      <Bell
                        className={`size-4 ${unread > 0 ? "text-blue-500" : ""}`}
                      />
                      {/* The count is hidden when the sidebar is narrow. */}
                      {unread > 0 && (
                        <span className="absolute top-1.5 right-1.5 hidden size-2 rounded-full bg-blue-500 group-data-[collapsible=icon]:block" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block font-medium">Notifications</span>
                      <span className="block text-xs text-muted-foreground">
                        {unread > 0 ? `${unread} unread` : "All caught up"}
                      </span>
                    </span>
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
                  isActive={pathname === "/overview"}
                  tooltip="Overview"
                  className="h-9"
                >
                  <Link to="/overview">
                    <LayoutDashboard />
                    <span>Overview</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarSeparator className="mx-0" />
        <SidebarGroup>
          <SidebarGroupLabel>Repository</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {sectionIds.map((id) => {
                const Icon = sectionIcons[id];
                const title = sectionTitle(id, current.provider);
                return (
                  <SidebarMenuItem key={id}>
                    <SidebarMenuButton
                      asChild
                      isActive={active === id}
                      tooltip={title}
                      className="h-9"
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
      <SidebarFooter className="border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={pathname === "/settings"}
              tooltip="Settings"
              className="h-9"
            >
              <Link to="/settings">
                <Settings />
                <span className="flex-1">Settings</span>
                <span className="text-xs text-muted-foreground">
                  v{version}
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
