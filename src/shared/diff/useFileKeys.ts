import { useEffect } from "react";

/** J and K move between files, except while typing. */
export function useFileKeys(onStep: (step: 1 | -1) => void) {
  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as Element).closest?.("input, textarea")) return;
      if (event.key === "j") onStep(1);
      if (event.key === "k") onStep(-1);
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [onStep]);
}
