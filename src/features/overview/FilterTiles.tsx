import { kinds, type Item, type Kind } from "./items";
import { kindStyles } from "./kindStyles";

interface Props {
  items: Item[];
  current: Kind | null;
  onChange: (kind: Kind | null) => void;
}

/** How much of each waits; pressing one narrows the list to it. */
export function FilterTiles({ items, current, onChange }: Props) {
  return (
    <div role="group" aria-label="Filter" className="grid grid-cols-3 gap-3">
      {kinds.map((kind) => {
        const { title, icon: Icon, tone } = kindStyles[kind];
        const count = items.filter((item) => item.kind === kind).length;
        const pressed = current === kind;
        return (
          <button
            key={kind}
            type="button"
            aria-pressed={pressed}
            disabled={count === 0}
            onClick={() => onChange(pressed ? null : kind)}
            className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 text-left shadow-sm transition-colors enabled:hover:border-ring/60 disabled:cursor-default disabled:opacity-60 ${pressed ? "border-ring ring-2 ring-ring/30" : ""}`}
          >
            <span
              className={`hidden size-10 shrink-0 place-content-center rounded-lg sm:grid ${count ? tone : "bg-muted text-muted-foreground"}`}
            >
              <Icon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-2xl leading-tight font-semibold tabular-nums">
                {count}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {title}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
