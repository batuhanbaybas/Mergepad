import { invoke, isTauri } from "@tauri-apps/api/core";

export function runCommand(
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  if (!isTauri()) {
    return Promise.reject({ kind: "desktopRequired" });
  }
  return invoke(name, args);
}
