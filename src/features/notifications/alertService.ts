import { z } from "zod";
import { runCommand } from "@/infrastructure/tauri/command";

const schema = z.object({
  enabled: z.boolean(),
  quiet: z.boolean(),
  quietFrom: z.number(),
  quietTo: z.number(),
  utcOffset: z.number(),
});
export type AlertSettings = z.infer<typeof schema>;

export interface AlertService {
  load(): Promise<AlertSettings>;
  save(settings: AlertSettings): Promise<void>;
  test(): Promise<void>;
}

export const alertService: AlertService = {
  async load() {
    return schema.parse(await runCommand("get_alert_settings", {}));
  },
  async save(settings) {
    await runCommand("set_alert_settings", { settings });
  },
  async test() {
    await runCommand("send_test_notification", {});
  },
};

/** Minutes east of UTC, as of now. */
const offset = () => -new Date().getTimezoneOffset();

/** Quiet hours are in local time, which the desktop process is told here. */
export async function syncTimeZone(service: AlertService = alertService) {
  const settings = await service.load();
  if (settings.utcOffset !== offset()) {
    await service.save({ ...settings, utcOffset: offset() });
  }
}

/** Also for clock changes while the app stays open. */
export function keepTimeZoneCurrent() {
  const sync = () => void syncTimeZone().catch(() => {});
  sync();
  window.addEventListener("focus", sync);
  window.setInterval(sync, 3_600_000);
}
