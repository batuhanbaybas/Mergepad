import { Activity, GitBranch, GitCommit, GitPullRequest } from "lucide-react";

export const sectionIds = ["pulls", "commits", "branches", "events"] as const;
export type SectionId = (typeof sectionIds)[number];

export const sectionIcons = {
  pulls: GitPullRequest,
  commits: GitCommit,
  branches: GitBranch,
  events: Activity,
};

export function sectionTitle(id: SectionId, provider: "github" | "gitlab" | "gitlabServer") {
  const titles = {
    pulls: `${provider === "github" ? "Pull" : "Merge"} requests`,
    commits: "Commits",
    branches: "Branches",
    events: "Activity",
  };
  return titles[id];
}

/** The section a screen belongs to, detail screens included. */
export function activeSection(
  pathname: string,
  tab?: string,
): SectionId | undefined {
  if (pathname.startsWith("/commits/")) return "commits";
  if (pathname.startsWith("/pull-requests/")) return "pulls";
  if (pathname !== "/pull-requests") return undefined;
  return sectionIds.find((id) => id === tab) ?? "pulls";
}
