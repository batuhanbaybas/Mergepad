import { useQueryClient } from "@tanstack/react-query";
import { AuthGate, GitLabServerForm, useProviders } from "@/features/auth";
import {
  useRepositorySelection,
  type Provider,
} from "@/features/repositories";

/** One account per row; any number can be connected. */
export function AccountsSection() {
  const client = useQueryClient();
  const { forget } = useRepositorySelection();
  const accounts = useProviders();

  // Cached data belongs to whoever was signed in before.
  function changed(provider: Provider) {
    for (const data of ["repositories", "pullRequests", "history", "comments", "overview"]) {
      client.removeQueries({ queryKey: [data, provider] });
    }
    client.removeQueries({ queryKey: ["repositories", "all"] });
  }

  return (
    <div className="flex flex-col gap-3">
        {accounts.map(({ id, title }) => (
          <AuthGate
            key={id}
            provider={id}
            title={title}
            onSessionChange={() => changed(id)}
            onSignOut={() => forget(id)}
          >
            {null}
          </AuthGate>
        ))}
        <GitLabServerForm
          onChange={() => {
            changed("gitlabServer");
            forget("gitlabServer");
          }}
        />
    </div>
  );
}
