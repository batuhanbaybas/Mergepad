import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/atoms/tabs";
import { HistoryTab, type Destination } from "@/features/history";
import { PullRequestList } from "@/features/pull-requests";
import type { Repository } from "@/features/repositories";

interface Props {
  repository: Repository;
  tab: RepositoryTab;
  onTabChange: (tab: RepositoryTab) => void;
  branch?: string;
  onClearBranch: () => void;
  onSelect: (to: Destination) => void;
}

export const repositoryTabs = [
  "pulls",
  "commits",
  "branches",
  "events",
] as const;
export type RepositoryTab = (typeof repositoryTabs)[number];

export function RepositoryTabs(props: Props) {
  const { repository, tab, onTabChange, onSelect } = props;
  const labels: Record<RepositoryTab, string> = {
    pulls: `${repository.provider === "github" ? "Pull" : "Merge"} requests`,
    commits: "Commits",
    branches: "Branches",
    events: "Activity",
  };

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => onTabChange(value as RepositoryTab)}
      className="gap-3"
    >
      <TabsList className="w-full">
        {repositoryTabs.map((value) => (
          <TabsTrigger key={value} value={value}>
            {labels[value]}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="pulls">
        <PullRequestList
          repository={repository}
          onOpen={(number) => onSelect({ type: "pull", number })}
        />
      </TabsContent>
      {(["commits", "branches", "events"] as const).map((kind) => (
        <TabsContent key={kind} value={kind}>
          <HistoryTab
            kind={kind}
            repository={repository}
            branch={props.branch}
            onClearBranch={props.onClearBranch}
            onSelect={onSelect}
          />
        </TabsContent>
      ))}
    </Tabs>
  );
}
