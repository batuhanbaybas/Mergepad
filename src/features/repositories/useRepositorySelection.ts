import { useSyncExternalStore } from "react";
import { createSelectionStore, repositoryKey } from "./selectionStore";
import type { Repository } from "./types";

const store = createSelectionStore(window.localStorage);

/** Makes the last opened repository current; false when there is none. */
export function restoreLastRepository(): boolean {
  if (store.load()) return true;
  const [latest] = store.loadRecent();
  if (latest) store.save(latest);
  return latest !== undefined;
}

interface Selection {
  selected: Repository | null;
  recent: Repository[];
}

// One snapshot for every component, so the sidebar and pages stay in step.
let snapshot: Selection | undefined;
const listeners = new Set<() => void>();

function read(): Selection {
  snapshot ??= { selected: store.load(), recent: store.loadRecent() };
  return snapshot;
}

function changed() {
  snapshot = undefined;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) snapshot = undefined;
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function select(repository: Repository | null) {
  store.save(repository);
  changed();
}

/** Call when a repository is actually opened. */
function open(repository: Repository) {
  store.remember(repository);
  select(repository);
}

function forget(provider: Repository["provider"]) {
  store.forget(provider);
  if (read().selected?.provider === provider) store.save(null);
  changed();
}

/** Takes a repository off the list; the next one becomes current. */
function remove(repository: Repository) {
  const { selected } = read();
  const rest = store.removeRecent(repository);
  if (selected && repositoryKey(selected) === repositoryKey(repository)) {
    store.save(rest[0] ?? null);
  }
  changed();
}

export function useRepositorySelection() {
  const { selected, recent } = useSyncExternalStore(subscribe, read);
  return { selected, recent, select, open, remove, forget };
}
