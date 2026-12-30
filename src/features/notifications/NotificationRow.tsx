import { Checkbox } from "@/components/ui/atoms/checkbox";
import { Avatar } from "@/shared/comments/Avatar";
import { timeAgo } from "@/shared/format/timeAgo";
import { kindLabels, type Entry, type Kind } from "./types";

interface Props {
  entry: Entry;
  selected: boolean;
  onSelect: (selected: boolean) => void;
  onOpen: () => void;
}

const tones: Partial<Record<Kind, string>> = {
  reviewRequested: "bg-amber-500/15 text-amber-300",
  changesRequested: "bg-rose-500/15 text-rose-300",
  mentioned: "bg-blue-500/15 text-blue-300",
  approved: "bg-emerald-500/15 text-emerald-300",
  merged: "bg-violet-500/15 text-violet-300",
};

export function NotificationRow(props: Props) {
  const { entry, selected, onSelect, onOpen } = props;
  const { activity, read } = entry;
  const where = activity.branch ?? `#${activity.number}`;
  const label = `${kindLabels[activity.kind]} ${where} ${activity.title}`;

  return (
    <li className={`flex items-start ${selected ? "bg-accent/50" : ""}`}>
      <Checkbox
        aria-label={`Select ${label}`}
        className="mt-5 ml-4"
        checked={selected}
        onCheckedChange={(on) => onSelect(on === true)}
      />
      <button
        type="button"
        className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 py-3 pr-4 pl-3 text-left hover:bg-accent"
        onClick={onOpen}
      >
        <Avatar name={activity.actor || "?"} url={null} />
        <span className="min-w-0 flex-1">
          <span
            className={`block text-sm break-words ${read ? "text-muted-foreground" : "font-semibold"}`}
          >
            {activity.title}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span
              className={`rounded-md px-1.5 py-0.5 font-medium ${tones[activity.kind] ?? "bg-muted text-foreground"}`}
            >
              {kindLabels[activity.kind]}
            </span>
            <span className="font-mono">{where}</span>
            {activity.actor && (
              <span className="font-semibold text-foreground">
                {activity.actor}
              </span>
            )}
            <span>{timeAgo(new Date(activity.at * 1000).toISOString())}</span>
          </span>
        </span>
        <span
          aria-label={read ? "Read" : "Unread"}
          className={`mt-2 size-2 shrink-0 rounded-full ${read ? "" : "bg-blue-500"}`}
        />
      </button>
    </li>
  );
}
