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
      <SidebarProvider>
        <AppSidebar current={selected} />
        <SidebarInset className="min-w-0">
          <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b bg-background px-3">
            <SidebarTrigger />
            <span className="truncate text-sm text-muted-foreground">
              {selected.fullName}
            </span>
          </header>
          <Outlet />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
