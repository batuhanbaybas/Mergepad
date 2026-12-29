import {
  createRootRoute,
  createRoute,
  createRouter,
  useNavigate,
} from "@tanstack/react-router";
import {
  RepositoryPicker,
  restoreLastRepository,
} from "@/features/repositories";
import { AppShell } from "./AppShell";
import { CommitPage } from "./CommitPage";
import { PullRequestPage } from "./PullRequestPage";
import { PullRequestsPage } from "./PullRequestsPage";
import { sectionIds, type SectionId } from "./sections";

const rootRoute = createRootRoute({
  component: AppShell,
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
  validateSearch: (
    search,
  ): {
    tab?: SectionId;
    branch?: string;
    /** What just happened to pull request `number`. */
    done?: "merged" | "closed";
    number?: number;
    /** Its branch and the revision it ended at. */
    source?: string;
    head?: string;
  } => ({
    tab: sectionIds.find((tab) => tab === search.tab),
    branch: typeof search.branch === "string" ? search.branch : undefined,
    done:
      search.done === "merged" || search.done === "closed"
        ? search.done
        : undefined,
    number: typeof search.number === "number" ? search.number : undefined,
    source: typeof search.source === "string" ? search.source : undefined,
    head: typeof search.head === "string" ? search.head : undefined,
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
