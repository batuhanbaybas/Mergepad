import { Card } from "@/components/ui/atoms/card";
import { Checkbox } from "@/components/ui/atoms/checkbox";
import type { Repository } from "@/features/repositories";
import { allKinds, kinds, type Kind, type Watch } from "./types";

interface Props {
  repository: Repository;
  watch?: Watch;
  disabled: boolean;
  onChange: (kinds: Kind[] | null, includeOwn: boolean) => void;
}

/** Whether, and about what, one repository notifies. */
export function RepositorySettings(props: Props) {
  const { repository, watch, disabled, onChange } = props;
  const includeOwn = watch?.includeOwn ?? false;

  return (
    <Card className="gap-3 px-4 py-3">
      <label className="flex items-center gap-3">
        <Checkbox
          checked={watch !== undefined}
          disabled={disabled}
          onCheckedChange={(on) =>
            onChange(on === true ? allKinds : null, includeOwn)
          }
        />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold break-all">
            {repository.fullName}
          </span>
          <span className="block text-xs text-muted-foreground">
            {repository.provider === "github" ? "GitHub" : "GitLab"}
            {watch ? " · notifications on" : " · notifications off"}
          </span>
        </span>
      </label>
      {watch && (
        <fieldset className="grid gap-2 border-t pt-3 sm:grid-cols-2">
          <legend className="sr-only">
            What to notify about for {repository.fullName}
          </legend>
          {allKinds.map((kind) => (
            <label key={kind} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={watch.kinds.includes(kind)}
                disabled={disabled}
                onCheckedChange={(on) =>
                  onChange(
                    allKinds.filter((k) =>
                      k === kind ? on === true : watch.kinds.includes(k),
                    ),
                    includeOwn,
                  )
                }
              />
              {kinds[kind]}
            </label>
          ))}
          <label className="flex items-center gap-2 border-t pt-2 text-sm sm:col-span-2">
            <Checkbox
              checked={includeOwn}
              disabled={disabled}
              onCheckedChange={(on) => onChange(watch.kinds, on === true)}
            />
            Also notify me about my own actions
          </label>
        </fieldset>
      )}
    </Card>
  );
}
