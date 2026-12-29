import { useNavigate } from "@tanstack/react-router";
import { InboxView } from "@/features/notifications";
import { useRepositorySelection } from "@/features/repositories";

export function NotificationsPage() {
  const navigate = useNavigate();
  const { open } = useRepositorySelection();

  return (
    <div className="flex w-full flex-col gap-3 p-3">
      <h1 className="text-lg font-semibold">Notifications</h1>
      <InboxView
        onSettings={() => void navigate({ to: "/settings" })}
        onOpen={({ repository, activity }) => {
          // The pull request screen shows the selected repository.
          open(repository);
          if (activity.branch) {
            void navigate({
              to: "/pull-requests",
              search: { tab: "commits", branch: activity.branch },
            });
            return;
          }
          void navigate({
            to: "/pull-requests/$number",
            params: { number: String(activity.number) },
          });
        }}
      />
    </div>
  );
}
