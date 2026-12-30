import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

/** Keeps the system's own title bar in step; `null` follows the system. */
export function setWindowTheme(theme: "light" | "dark" | null) {
  if (!isTauri()) return;
  // A title bar in the other color is not worth failing over.
  void Promise.resolve()
    .then(() => getCurrentWindow().setTheme(theme))
    .catch(() => {});
}
