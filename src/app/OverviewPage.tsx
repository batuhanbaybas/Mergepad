import { useNavigate } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { useInbox } from "@/features/notifications";
import { OverviewView, type Target } from "@/features/overview";
import { useRepositorySelection } from "@/features/repositories";
import { latestActivity, overviewTargets, unreadMentions } from "./overviewData";

export function OverviewPage() {
  const navigate = useNavigate();
  const { recent, open } = useRepositorySelection();
  const { query, markRead } = useInbox();

  // Without the watched repositories the list would be a partial one.
  if (query.isPending) {
    return <Skeleton className="m-3 h-40" />;
  }

  function openRequest({ repository }: Pick<Target, "repository">, n: number) {
    // The pull request screen shows the selected repository.
    open(repository);
    void navigate({
      to: "/pull-requests/$number",
      params: { number: String(n) },
    });
  }

  return (
    <div className="mx-auto w-full max-w-5xl p-4 md:p-6">
      <OverviewView
        activity={latestActivity(query.data?.entries ?? [])}
        targets={overviewTargets(query.data?.watches ?? [], recent)}
        mentions={unreadMentions(query.data?.entries ?? [])}
        onOpenRepository={({ repository }) => {
          open(repository);
          void navigate({ to: "/pull-requests", search: { tab: "pulls" } });
        }}
        onOpenRequest={openRequest}
        onOpenMention={(mention) => {
          markRead.mutate([mention.id]);
          openRequest(mention, mention.number);
        }}
      />
    </div>
  );
}
