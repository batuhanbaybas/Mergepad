import { useEffect, useEffectEvent } from "react";

/** Escape leaves a screen, but not while something is being typed. */
export function useEscape(leave: () => void) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const typing =
      event.target instanceof HTMLElement &&
      event.target.closest("input, textarea, select, [contenteditable]");
    if (event.key === "Escape" && !event.defaultPrevented && !typing) leave();
  });

  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
}
