import { NotificationSettings } from "@/features/notifications";
import {
  listRepositories,
  useRepositorySelection,
} from "@/features/repositories";

/** A provider that is not signed in simply offers nothing. */
async function loadAll() {
  const results = await Promise.allSettled([
    listRepositories("github"),
    listRepositories("gitlab"),
  ]);
  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
}

export function SettingsPage() {
  const { recent } = useRepositorySelection();

  return (
    <div className="flex w-full max-w-3xl flex-col gap-3 p-3">
      <h1 className="text-lg font-semibold">Notification settings</h1>
      <NotificationSettings recent={recent} loadAll={loadAll} />
    </div>
  );
}
