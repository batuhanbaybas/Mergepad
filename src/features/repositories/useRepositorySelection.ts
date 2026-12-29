import { useState } from "react";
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

export function useRepositorySelection() {
  const [selected, setSelected] = useState(() => store.load());

  const [recent, setRecent] = useState(() => store.loadRecent());

  function select(repository: Repository | null) {
    store.save(repository);
    setSelected(repository);
  }

  /** Call when a repository is actually opened. */
  function open(repository: Repository) {
    select(repository);
    setRecent(store.remember(repository));
  }

  function forget(provider: Repository["provider"]) {
    if (selected?.provider === provider) select(null);
    setRecent(store.forget(provider));
  }

  /** Takes a repository off the list; the next one becomes current. */
  function remove(repository: Repository) {
    const rest = store.removeRecent(repository);
    setRecent(rest);
    if (selected && repositoryKey(selected) === repositoryKey(repository)) {
      select(rest[0] ?? null);
    }
  }

  return { selected, recent, select, open, remove, forget };
}
