import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Outlet, useRouterState } from "@tanstack/react-router";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/atoms/sidebar";
import { TooltipProvider } from "@/components/ui/atoms/tooltip";
import {
  ConnectProvider,
  useAuthStatus,
  useProviders,
} from "@/features/auth";
import {
  useRepositorySelection,
  type Repository,
} from "@/features/repositories";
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
            <SignedIn repository={selected}>
              <Outlet />
            </SignedIn>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}

/** Offers signing in where the user is, once the session has ended. */
function SignedIn(props: { repository: Repository; children: ReactNode }) {
  const { provider } = props.repository;
  const path = useRouterState({ select: (s) => s.location.pathname });
  // These two show more than the current repository, and manage accounts.
  const independent = path === "/settings" || path === "/notifications";
  const status = useAuthStatus(provider);
  const client = useQueryClient();
  const providers = useProviders();
  if (independent || status.data !== false) return props.children;

  return (
    <div className="mx-auto w-full max-w-md p-3">
      <ConnectProvider
        provider={provider}
        title={providers.find((p) => p.id === provider)?.title ?? "GitLab"}
        onSignedIn={() => void client.invalidateQueries()}
      />
    </div>
  );
}
