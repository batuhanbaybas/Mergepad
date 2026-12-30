import { useNavigate } from "@tanstack/react-router";
import type { Entry } from "@/features/notifications";
import { useRepositorySelection } from "@/features/repositories";

/** Goes to what a notification is about. */
export function useOpenNotification() {
  const navigate = useNavigate();
  const { open } = useRepositorySelection();

  return ({ repository, activity }: Entry) => {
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
  };
}
