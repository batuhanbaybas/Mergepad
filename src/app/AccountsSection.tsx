import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/atoms/card";
import { AuthGate } from "@/features/auth";
import {
  useRepositorySelection,
  type Provider,
} from "@/features/repositories";

const accounts: { id: Provider; title: string }[] = [
  { id: "github", title: "GitHub" },
  { id: "gitlab", title: "GitLab" },
];

/** Both providers side by side; either or both can be connected. */
export function AccountsSection() {
  const client = useQueryClient();
  const { forget } = useRepositorySelection();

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
        Connect both to open and watch repositories from GitHub and GitLab.
      </p>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {accounts.map(({ id, title }) => (
          <Card key={id} className="px-4 py-3">
            <AuthGate
              provider={id}
              title={title}
              onSessionChange={() => changed(id)}
              onSignOut={() => forget(id)}
            >
              {null}
            </AuthGate>
          </Card>
        ))}
      </div>
    </section>
  );
}
