import { useState } from "react";

const KEY = "mergepad.groupByAuthor";

/** The chosen view, remembered for both the commit and request lists. */
export function useGroupByAuthor() {
  const [grouped, setGrouped] = useState(
    () => localStorage.getItem(KEY) === "true",
  );

  function change(next: boolean) {
    localStorage.setItem(KEY, String(next));
    setGrouped(next);
  }

  return [grouped, change] as const;
}
