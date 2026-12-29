import { isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

/** Listens until the returned function is called. Silent outside the app. */
export function onAppEvent(name: string, handle: () => void): () => void {
  if (!isTauri()) return () => {};
  // A failed subscription only means waiting for the next poll.
  const stop = listen(name, handle).catch(() => () => {});
  return () => void stop.then((unlisten) => unlisten());
}
