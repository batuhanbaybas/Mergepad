import { Checkbox } from "@/components/ui/atoms/checkbox";
import { timeAgo } from "@/shared/format/timeAgo";
import { KindIcon } from "./KindIcon";
import { kindLabels, type Entry } from "./types";

interface Props {
  entry: Entry;
  selected: boolean;
  onSelect: (selected: boolean) => void;
  onOpen: () => void;
}

export function NotificationRow(props: Props) {
  const { entry, selected, onSelect, onOpen } = props;
  const { activity, read } = entry;
  const where = activity.branch ?? `#${activity.number}`;
  const label = `${kindLabels[activity.kind]} ${where} ${activity.title}`;

  return (
    <li
      className={`flex items-center border-l-2 ${read ? "border-l-transparent" : "border-l-blue-500 bg-blue-500/5"} ${selected ? "bg-accent/60" : ""}`}
    >
      <Checkbox
        aria-label={`Select ${label}`}
        className="ml-3"
        checked={selected}
        onCheckedChange={(on) => onSelect(on === true)}
      />
      <button
        type="button"
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3 pr-4 pl-3 text-left hover:bg-accent"
        onClick={onOpen}
      >
        <KindIcon kind={activity.kind} />
        <span className="min-w-0 flex-1">
          <span
            className={`block text-sm break-words ${read ? "text-muted-foreground" : "font-semibold"}`}
          >
            {activity.title}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {kindLabels[activity.kind]}
            </span>
            {activity.actor && ` · ${activity.actor}`}
            {" · "}
            <span className="font-mono">{where}</span>
          </span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {timeAgo(new Date(activity.at * 1000).toISOString())}
        </span>
        <span
          aria-label={read ? "Read" : "Unread"}
          className={`size-2 shrink-0 rounded-full ${read ? "" : "bg-blue-500"}`}
        />
      </button>
    </li>
  );
}
