import { CircleCheck } from "lucide-react";
import { RepositoryAvatar } from "@/features/repositories";
import { errorMessage } from "@/shared/errors/commandError";
import { RelativeTime } from "@/shared/format/RelativeTime";
import { toneOf } from "@/shared/format/tone";
import { kinds, openCount, type Item } from "./items";
import { kindStyles } from "./kindStyles";
import type { Target } from "./types";
import type { OverviewQuery } from "./useOverviews";

interface Props {
  target: Target;
  query: OverviewQuery;
  /** What waits in this repository. */
  items: Item[];
  onOpen: () => void;
}

export function ProjectCard({ target, query, items, onOpen }: Props) {
  const { repository, watched } = target;
  const { data, error, isFetching, dataUpdatedAt } = query;
  const slash = repository.fullName.lastIndexOf("/");
  const unchecked = data?.unchecked ?? 0;

  return (
    <button
      type="button"
      className="flex cursor-pointer flex-col gap-3 rounded-xl border bg-card p-4 text-left shadow-sm transition-colors hover:border-ring/60"
      onClick={onOpen}
    >
      <span className="flex items-center gap-3">
        <RepositoryAvatar
          fullName={repository.fullName}
          className={toneOf(repository.fullName)}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">
            {repository.fullName.slice(slash + 1)}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {repository.fullName.slice(0, slash)} ·{" "}
            {repository.provider === "github" ? "GitHub" : "GitLab"}
          </span>
        </span>
        {data && (
          <span className="shrink-0 text-right">
            <span className="block text-lg leading-tight font-semibold tabular-nums">
              {openCount(data)}
            </span>
            <span className="block text-xs text-muted-foreground">open</span>
          </span>
        )}
      </span>
      <span className="flex min-h-6 flex-wrap items-center gap-1.5">
        {kinds.map((kind) => {
          const count = items.filter((item) => item.kind === kind).length;
          const { label, icon: Icon, tone } = kindStyles[kind];
          return (
            count > 0 && (
              <span
                key={kind}
                title={label}
                className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${tone}`}
              >
                <Icon className="size-3.5" />
                {count}
                <span className="sr-only">{label}</span>
              </span>
            )
          );
        })}
        {items.length === 0 && data && !error && unchecked === 0 && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CircleCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            All clear
          </span>
        )}
      </span>
      {error != null && !isFetching && (
        <span className="text-xs text-destructive">
          {errorMessage(error)}
          {data && " Showing what was read before."}
        </span>
      )}
      <span className="mt-auto block text-xs text-muted-foreground">
        {isFetching && (data ? "Updating…" : "Checking…")}
        {!isFetching && dataUpdatedAt > 0 && (
          <>
            Updated{" "}
            <RelativeTime value={new Date(dataUpdatedAt).toISOString()} />
          </>
        )}
        {!isFetching && dataUpdatedAt === 0 && "Not read yet"}
        {!watched && " · mentions off"}
        {unchecked > 0 && ` · ${unchecked} of your requests not checked`}
      </span>
    </button>
  );
}
