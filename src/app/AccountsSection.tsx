import { useQueryClient } from "@tanstack/react-query";
import { AuthGate, GitLabServerForm, useProviders } from "@/features/auth";
import {
  useRepositorySelection,
  type Provider,
} from "@/features/repositories";

/** Every account side by side; any number can be connected. */
export function AccountsSection() {
  const client = useQueryClient();
  const { forget } = useRepositorySelection();
  const accounts = useProviders();

  // Cached data belongs to whoever was signed in before.
  function changed(provider: Provider) {
    for (const data of ["repositories", "pullRequests", "history", "comments"]) {
      client.removeQueries({ queryKey: [data, provider] });
    }
    client.removeQueries({ queryKey: ["repositories", "all"] });
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Accounts</h2>
      <p className="text-sm text-muted-foreground">
        Connect the accounts you open and watch repositories from.
      </p>
      <div className="grid items-start gap-3 lg:grid-cols-2">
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
    </section>
  );
}
