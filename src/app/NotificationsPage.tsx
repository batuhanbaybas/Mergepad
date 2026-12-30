import { useNavigate } from "@tanstack/react-router";
import { InboxView } from "@/features/notifications";
import { useOpenNotification } from "./useOpenNotification";

export function NotificationsPage() {
  const navigate = useNavigate();
  const openNotification = useOpenNotification();

  return (
    <div className="flex w-full flex-col gap-3 p-3">
      <h1 className="text-lg font-semibold">Notifications</h1>
      <InboxView
        onSettings={() =>
          void navigate({
            to: "/settings",
            search: { section: "notifications" },
          })
        }
        onOpen={openNotification}
      />
    </div>
  );
}
