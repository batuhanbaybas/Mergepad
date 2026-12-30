import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/atoms/badge";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Switch } from "@/components/ui/atoms/switch";
import type { Repository } from "@/features/repositories";
import { toneOf } from "@/shared/format/tone";
import { timeAgo } from "@/shared/format/timeAgo";
import { KindPicker } from "./KindPicker";
import { allKinds, type Kind, type Watch } from "./types";

interface Props {
  repository: Repository;
  watch?: Watch;
  disabled: boolean;
  onChange: (kinds: Kind[] | null, includeOwn: boolean) => void;
}

function status(watch: Watch | undefined): string {
  if (!watch) return "Notifications off";
  if (watch.error) return `Last check failed: ${watch.error}`;
  if (watch.checkedAt === null) return "Waiting for the first check";
  return `Checked ${timeAgo(new Date(watch.checkedAt * 1000).toISOString())}`;
}

/** Whether, and about what, one repository notifies. */
export function RepositorySettings(props: Props) {
  const { repository, watch, disabled, onChange } = props;
  const [open, setOpen] = useState(false);
  const includeOwn = watch?.includeOwn ?? false;
  const [owner, name] = [
    repository.fullName.slice(0, repository.fullName.lastIndexOf("/")),
    repository.fullName.slice(repository.fullName.lastIndexOf("/") + 1),
  ];

  return (
    <Card
      className={`gap-0 overflow-hidden py-0 ${watch ? "" : "border-dashed"}`}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <span
          aria-hidden
          className={`grid size-10 shrink-0 place-content-center rounded-lg text-sm font-semibold uppercase ${toneOf(repository.fullName)}`}
        >
          {name.charAt(0)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold break-all">{name}</span>
          <span
            className={`block text-xs break-words ${watch?.error ? "text-destructive" : "text-muted-foreground"}`}
          >
            {owner} · {repository.provider === "github" ? "GitHub" : "GitLab"}
            {" · "}
            {status(watch)}
          </span>
        </span>
        {watch && (
          <Badge variant="secondary" className="shrink-0">
            {watch.kinds.length} of {allKinds.length} events
          </Badge>
        )}
        <Switch
          aria-label={`Notify about ${repository.fullName}`}
          checked={watch !== undefined}
          disabled={disabled}
          onCheckedChange={(on) => onChange(on ? allKinds : null, includeOwn)}
        />
        {watch && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={open}
            aria-label={`Options for ${repository.fullName}`}
            onClick={() => setOpen(!open)}
          >
            Customize
            <ChevronDown className={open ? "rotate-180" : ""} />
          </Button>
        )}
      </div>
      {watch && open && (
        <div className="flex flex-col gap-3 border-t px-4 py-3">
          <KindPicker
            selected={watch.kinds}
            disabled={disabled}
            onChange={(kinds) => onChange(kinds, includeOwn)}
          />
          <label className="flex items-center gap-3 border-t pt-3">
            <span className="min-w-0 flex-1">
              <span className="block text-sm">
                Also notify me about my own actions
              </span>
              <span className="block text-xs text-muted-foreground">
                Useful for trying notifications on your own.
              </span>
            </span>
            <Switch
              aria-label="Also notify me about my own actions"
              checked={includeOwn}
              disabled={disabled}
              onCheckedChange={(on) => onChange(watch.kinds, on)}
            />
          </label>
        </div>
      )}
    </Card>
  );
}
