import { Button } from "@/components/ui/atoms/button";
import { Checkbox } from "@/components/ui/atoms/checkbox";
import { allKinds, kindGroups, kinds, type Kind } from "./types";

interface Props {
  selected: Kind[];
  disabled: boolean;
  onChange: (selected: Kind[]) => void;
}

/** Which kinds of activity notify, grouped by what they are about. */
export function KindPicker({ selected, disabled, onChange }: Props) {
  // Sent in one fixed order, whatever order they were ticked in.
  const toggle = (kind: Kind, on: boolean) =>
    onChange(
      allKinds.filter((k) => (k === kind ? on : selected.includes(k))),
    );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-1">
        <span className="mr-auto text-sm text-muted-foreground">
          {selected.length === 0
            ? "Nothing selected, so you will not be notified."
            : `${selected.length} of ${allKinds.length} selected`}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled || selected.length === allKinds.length}
          onClick={() => onChange(allKinds)}
        >
          Select all
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled || selected.length === 0}
          onClick={() => onChange([])}
        >
          Clear all
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {kindGroups.map((group) => (
          <fieldset key={group.title} className="rounded-lg border p-2">
            <legend className="px-1 text-xs font-medium text-muted-foreground">
              {group.title}
            </legend>
            {group.kinds.map((kind) => (
              <label
                key={kind}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
              >
                <Checkbox
                  checked={selected.includes(kind)}
                  disabled={disabled}
                  onCheckedChange={(on) => toggle(kind, on === true)}
                />
                {kinds[kind]}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
    </div>
  );
}
