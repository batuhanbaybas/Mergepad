import { useState } from "react";
import { z } from "zod";
import type { ViewMode } from "./DiffTable";

const KEY = "mergepad.diffView";
const schema = z.object({
  mode: z.enum(["unified", "split"]),
  wrap: z.boolean(),
  showFiles: z.boolean(),
});
const defaults = { mode: "unified" as ViewMode, wrap: false, showFiles: true };

function load() {
  try {
    return schema.parse(JSON.parse(localStorage.getItem(KEY) ?? ""));
  } catch {
    return defaults;
  }
}

/** How diffs are shown; remembered across files and launches. */
export function useViewSettings() {
  const [settings, setSettings] = useState(load);

  function update(change: Partial<typeof defaults>) {
    const next = { ...settings, ...change };
    localStorage.setItem(KEY, JSON.stringify(next));
    setSettings(next);
  }

  return { ...settings, update };
}

export type ViewSettings = ReturnType<typeof useViewSettings>;
