import { Outlet } from "@tanstack/react-router";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/atoms/sidebar";
import { TooltipProvider } from "@/components/ui/atoms/tooltip";
import { useRepositorySelection } from "@/features/repositories";
import { AppSidebar } from "./AppSidebar";

/** The sidebar appears once there is a repository to navigate. */
export function AppShell() {
  const { selected } = useRepositorySelection();
  if (!selected) return <Outlet />;

  return (
    <TooltipProvider>
      {/* The window itself never scrolls; only what is inside a screen does. */}
      <SidebarProvider className="h-svh overflow-hidden">
        <AppSidebar current={selected} />
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
            <SidebarTrigger />
            <span className="truncate text-sm text-muted-foreground">
              {selected.fullName}
            </span>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
