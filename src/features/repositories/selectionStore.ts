import { repositorySchema, type Repository } from "./types";

const STORAGE_KEY = "mergepad.selectedRepository";
const RECENT_KEY = "mergepad.recentRepositories";
const RECENT_LIMIT = 6;

/** Exactly one repository can be selected. */
export interface SelectionStore {
  load(): Repository | null;
  save(repository: Repository | null): void;
  /** Repositories the user has opened, newest first. */
  loadRecent(): Repository[];
  remember(repository: Repository): Repository[];
  forget(provider: Repository["provider"]): Repository[];
  removeRecent(repository: Repository): Repository[];
}

export function repositoryKey({ provider, host, id }: Repository): string {
  return `${provider}:${host}:${id}`;
}

export function createSelectionStore(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): SelectionStore {
  function load() {
    try {
      const raw: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? "null");
      return repositorySchema.parse(raw);
    } catch {
      return null;
    }
  }

  function loadRecent() {
    try {
      const raw: unknown = JSON.parse(storage.getItem(RECENT_KEY) ?? "null");
      return repositorySchema.array().parse(raw);
    } catch {
      // Selections made before this list existed still count.
      const current = load();
      return current ? [current] : [];
    }
  }

  function writeRecent(list: Repository[]) {
    storage.setItem(RECENT_KEY, JSON.stringify(list));
    return list;
  }

  return {
    load,
    loadRecent,
    save(repository) {
      if (repository) {
        storage.setItem(STORAGE_KEY, JSON.stringify(repository));
      } else {
        storage.removeItem(STORAGE_KEY);
      }
    },
    remember(repository) {
      const key = repositoryKey(repository);
      const others = loadRecent().filter((r) => repositoryKey(r) !== key);
      return writeRecent([repository, ...others].slice(0, RECENT_LIMIT));
    },
    removeRecent(repository) {
      const key = repositoryKey(repository);
      return writeRecent(loadRecent().filter((r) => repositoryKey(r) !== key));
    },
    forget(provider) {
      return writeRecent(loadRecent().filter((r) => r.provider !== provider));
    },
  };
}
