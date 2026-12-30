import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/atoms/tabs";
import { AuthGate, useAuthStatus, useProviders } from "@/features/auth";
import { ConnectScreen } from "./ConnectScreen";
import { ProviderRepositories } from "./ProviderRepositories";
import { RecentRepositories } from "./RecentRepositories";
import { listRepositories } from "./repositoryService";
import { repositoryKey } from "./selectionStore";
import type { Provider, Repository } from "./types";
import { useRepositorySelection } from "./useRepositorySelection";

export function RepositoryPicker({ onContinue }: { onContinue: () => void }) {
  const selection = useRepositorySelection();
  const { selected } = selection;
  function view(repository: Repository) {
    selection.open(repository);
    onContinue();
  }
  const client = useQueryClient();
  const github = useAuthStatus("github");
  const gitlab = useAuthStatus("gitlab");
  const providers = useProviders();
  // Only the company's GitLab may be connected.
  const hasServer = providers.some((p) => p.id === "gitlabServer");
  // Another account may sign in next: forget this one's data and choice.
  function dropCache(provider: Provider) {
    client.removeQueries({ queryKey: ["repositories", provider] });
    client.removeQueries({ queryKey: ["pullRequests", provider] });
    client.removeQueries({ queryKey: ["history", provider] });
    client.removeQueries({ queryKey: ["comments", provider] });
  }

  if (github.isPending || gitlab.isPending) {
    return <Skeleton className="m-4 h-40" />;
  }
  if (!github.data && !gitlab.data && !hasServer) return <ConnectScreen />;

  return (
    <div className="flex min-h-full w-full flex-col gap-4 p-3">
      <header className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">
          Choose a repository
        </h1>
        <p className="text-sm text-muted-foreground">
          Click a repository to see what is waiting for review.
        </p>
      </header>
      <RecentRepositories
        repositories={selection.recent}
        onOpen={view}
        onRemove={selection.remove}
      />
      <Tabs
        defaultValue={selected?.provider ?? (github.data ? "github" : "gitlab")}
        className="flex-1 gap-4"
      >
        <TabsList className="w-full">
          {providers.map(({ id, title }) => (
            <TabsTrigger key={id} value={id}>
              {title}
            </TabsTrigger>
          ))}
        </TabsList>
        {providers.map(({ id, title }) => (
          <TabsContent key={id} value={id}>
            <AuthGate
              provider={id}
              title={title}
              onSessionChange={() => dropCache(id)}
              onSignOut={() => selection.forget(id)}
            >
              <ProviderRepositories
                provider={id}
                title={title}
                load={listRepositories}
                currentKey={selected ? repositoryKey(selected) : ""}
                onOpen={view}
              />
            </AuthGate>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
