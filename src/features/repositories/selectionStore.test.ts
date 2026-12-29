import { describe, expect, it } from "vitest";
import { createSelectionStore } from "./selectionStore";
import type { Repository } from "./types";

function memoryStorage(initial: string | null = null) {
  const values = new Map<string, string>();
  if (initial) values.set("mergepad.selectedRepository", initial);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, next: string) => void values.set(key, next),
    removeItem: (key: string) => void values.delete(key),
  };
}

const repository = (id: string): Repository => ({
  provider: "github",
  host: "github.com",
  id,
  fullName: `acme/${id}`,
  url: "https://github.com/acme",
  isPrivate: false,
  description: null,
});

describe("selection store", () => {
  it("keeps only the latest repository", () => {
    const storage = memoryStorage();
    const store = createSelectionStore(storage);
    store.save(repository("1"));
    store.save(repository("2"));
    expect(createSelectionStore(storage).load()?.id).toBe("2");
  });

  it("lists opened repositories newest first without duplicates", () => {
    const store = createSelectionStore(memoryStorage());
    store.remember(repository("1"));
    store.remember(repository("2"));
    store.remember(repository("1"));
    expect(store.loadRecent().map((r) => r.id)).toEqual(["1", "2"]);
    expect(store.forget("github")).toEqual([]);
  });

  it("removes a single recent repository", () => {
    const store = createSelectionStore(memoryStorage());
    store.remember(repository("1"));
    store.remember(repository("2"));
    expect(store.removeRecent(repository("2")).map((r) => r.id)).toEqual(["1"]);
  });

  it("ignores corrupt data", () => {
    expect(createSelectionStore(memoryStorage("{oops")).load()).toBeNull();
  });
});
