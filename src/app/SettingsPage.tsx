import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/atoms/button";
import { useProviders } from "@/features/auth";
import { NotificationSettings } from "@/features/notifications";
import {
  listRepositories,
  useRepositorySelection,
} from "@/features/repositories";
import { AccountsSection } from "./AccountsSection";

export function SettingsPage() {
  const { recent, selected } = useRepositorySelection();
  const providers = useProviders();

  /** A provider that is not signed in simply offers nothing. */
  async function loadAll() {
    const results = await Promise.allSettled(
      providers.map(({ id }) => listRepositories(id)),
    );
    return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  }

  return (
    <div className="flex w-full flex-col gap-3 p-3">
      <h1 className="text-lg font-semibold">Settings</h1>
      {/* Signing out can leave no repository, and with it no sidebar. */}
      {!selected && (
        <Button asChild variant="outline" size="sm" className="self-start">
          <Link to="/">Back to repositories</Link>
        </Button>
      )}
      <AccountsSection />
      <h2 className="mt-3 text-sm font-semibold">Notifications</h2>
      <NotificationSettings recent={recent} loadAll={loadAll} />
    </div>
  );
}
