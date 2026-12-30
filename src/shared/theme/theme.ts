import { useSyncExternalStore } from "react";
import { setWindowTheme } from "@/infrastructure/tauri/window";

export type Theme = "system" | "light" | "dark";

const KEY = "mergepad.theme";
const listeners = new Set<() => void>();
const systemDark = () => window.matchMedia?.("(prefers-color-scheme: dark)");

export function getTheme(): Theme {
  const saved = localStorage.getItem(KEY);
  return saved === "light" || saved === "dark" ? saved : "system";
}

function paint() {
  const theme = getTheme();
  const dark = theme === "system" ? !!systemDark()?.matches : theme === "dark";
  document.documentElement.classList.toggle("dark", dark);
}

export function setTheme(theme: Theme) {
  localStorage.setItem(KEY, theme);
  setWindowTheme(theme === "system" ? null : theme);
  paint();
  listeners.forEach((listener) => listener());
}

/** Once, before the first render. */
export function startTheme() {
  const theme = getTheme();
  setWindowTheme(theme === "system" ? null : theme);
  paint();
  systemDark()?.addEventListener("change", paint);
}

export function useTheme() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getTheme);
}
