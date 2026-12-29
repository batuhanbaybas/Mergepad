import { openUrl } from "@tauri-apps/plugin-opener";

/** Opens only web links; content shown in the app is written by others. */
export async function openExternal(url: string) {
  if (/^https?:\/\//i.test(url)) await openUrl(url);
}
