import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  useNavigate,
} from "@tanstack/react-router";
import {
  RepositoryPicker,
  restoreLastRepository,
} from "@/features/repositories";
import { CommitPage } from "./CommitPage";
import { PullRequestPage } from "./PullRequestPage";
import { PullRequestsPage } from "./PullRequestsPage";
import { repositoryTabs, type RepositoryTab } from "./RepositoryTabs";

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

function RepositoriesPage() {
  const navigate = useNavigate();
  return (
    <RepositoryPicker
      onContinue={() => void navigate({ to: "/pull-requests" })}
    />
  );
}

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: RepositoriesPage,
});

const pullRequestsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pull-requests",
  component: PullRequestsPage,
  validateSearch: (search): { tab?: RepositoryTab; branch?: string } => ({
    tab: repositoryTabs.find((tab) => tab === search.tab),
    branch: typeof search.branch === "string" ? search.branch : undefined,
  }),
});

const pullRequestRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pull-requests/$number",
  component: PullRequestPage,
});

const commitRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/commits/$sha",
  component: CommitPage,
});

const routeTree = rootRoute.addChildren([
  commitRoute,
  indexRoute,
  pullRequestsRoute,
  pullRequestRoute,
]);

// On launch, go straight to the last repository instead of choosing again.
if (window.location.pathname === "/" && restoreLastRepository()) {
  window.history.replaceState(null, "", "/pull-requests");
}

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
