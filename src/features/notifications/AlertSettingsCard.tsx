import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Input } from "@/components/ui/atoms/input";
import { Switch } from "@/components/ui/atoms/switch";
import { errorMessage } from "@/shared/errors/commandError";
import {
  alertService,
  type AlertService,
  type AlertSettings,
} from "./alertService";

const queryKey = ["alerts"];
const two = (n: number) => String(n).padStart(2, "0");
const toTime = (minutes: number) =>
  `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

/** Desktop alerts: on or off, quiet hours and a test. */
export function AlertSettingsCard({
  service = alertService,
}: {
  service?: AlertService;
}) {
  const client = useQueryClient();
  const query = useQuery({ queryKey, queryFn: () => service.load() });
  const save = useMutation({
    mutationFn: (next: AlertSettings) => service.save(next),
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
  const test = useMutation({ mutationFn: () => service.test() });
  const settings = query.data;
  const failure = query.error ?? save.error ?? test.error;

  const change = (next: Partial<AlertSettings>) =>
    settings &&
    save.mutate({
      ...settings,
      ...next,
      utcOffset: -new Date().getTimezoneOffset(),
    });

  const time = (label: string, key: "quietFrom" | "quietTo") => (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      {label}
      <Input
        type="time"
        className="w-32"
        value={settings ? toTime(settings[key]) : ""}
        onChange={(event) =>
          event.target.value &&
          change({ [key]: toMinutes(event.target.value) })
        }
      />
    </label>
  );

  return (
    <Card className="gap-0 divide-y py-0">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <span className="min-w-48 flex-1">
          <span className="block text-sm font-medium">
            Desktop notifications
          </span>
          <span className="block text-xs text-muted-foreground">
            Everything still appears under Notifications when these are off.
          </span>
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={test.isPending}
          onClick={() => test.mutate()}
        >
          <BellRing />
          Send test
        </Button>
        <Switch
          aria-label="Desktop notifications"
          checked={settings?.enabled ?? false}
          disabled={!settings || save.isPending}
          onCheckedChange={(enabled) => change({ enabled })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <span className="min-w-48 flex-1">
          <span className="block text-sm font-medium">Quiet hours</span>
          <span className="block text-xs text-muted-foreground">
            No desktop alerts in this period; they are not repeated later.
          </span>
        </span>
        <Switch
          aria-label="Quiet hours"
          checked={settings?.quiet ?? false}
          disabled={!settings?.enabled || save.isPending}
          onCheckedChange={(quiet) => change({ quiet })}
        />
        {settings?.quiet && settings.enabled && (
          <div className="flex w-full flex-wrap gap-4">
            {time("From", "quietFrom")}
            {time("To", "quietTo")}
          </div>
        )}
      </div>
      {test.isSuccess && (
        <p role="status" className="px-4 py-2 text-xs text-muted-foreground">
          Sent. If nothing appeared, allow Mergepad in your system's
          notification settings.
        </p>
      )}
      {failure != null && (
        <p role="alert" className="px-4 py-2 text-xs text-destructive">
          {errorMessage(failure)}
        </p>
      )}
    </Card>
  );
}
