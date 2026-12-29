import { Checkbox } from "@/components/ui/atoms/checkbox";
import { timeAgo } from "@/shared/format/timeAgo";
import { kinds, type Entry } from "./types";

interface Props {
  entry: Entry;
  selected: boolean;
  onSelect: (selected: boolean) => void;
  onOpen: () => void;
}

export function NotificationRow(props: Props) {
  const { entry, selected, onSelect, onOpen } = props;
  const { activity, repository, read } = entry;
  const title = activity.branch
    ? `Push to ${activity.branch} · ${activity.title}`
    : `${kinds[activity.kind]} · #${activity.number} ${activity.title}`;

  return (
    <li className={`flex items-start ${selected ? "bg-accent/50" : ""}`}>
      <Checkbox
        aria-label={`Select ${title}`}
        className="mt-4 ml-4"
        checked={selected}
        onCheckedChange={(on) => onSelect(on === true)}
      />
      <button
        type="button"
        className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 py-3 pr-4 pl-3 text-left hover:bg-accent"
        onClick={onOpen}
      >
        <span
          aria-label={read ? "Read" : "Unread"}
          className={`mt-1.5 size-2 shrink-0 rounded-full ${read ? "" : "bg-blue-500"}`}
        />
        <span className="min-w-0 flex-1">
          <span
            className={`block text-sm break-words ${read ? "text-muted-foreground" : "font-semibold"}`}
          >
            {title}
          </span>
          <span className="block text-xs text-muted-foreground">
            {repository.fullName}
            {activity.actor && ` · ${activity.actor}`}
            {` · ${timeAgo(new Date(activity.at * 1000).toISOString())}`}
          </span>
        </span>
      </button>
    </li>
  );
}
