// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NotificationSettings } from "./NotificationSettings";
import { allKinds, type Inbox } from "./types";

const repository = {
  provider: "github" as const,
  host: "github.com",
  id: "1",
  fullName: "acme/api",
  url: "https://x.test/acme/api",
  isPrivate: false,
  description: null,
};

function show(watches: Inbox["watches"]) {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  const service = {
    load: vi.fn().mockResolvedValue({ watches, entries: [] }),
    watch: vi.fn().mockResolvedValue(undefined),
    markRead: vi.fn(),
    remove: vi.fn(),
    checkNow: vi.fn(),
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NotificationSettings
        recent={[repository]}
        loadAll={() => Promise.resolve([])}
        service={service}
      />
    </QueryClientProvider>,
  );
  return service;
}

afterEach(cleanup);

describe("NotificationSettings", () => {
  it("turns a repository on with every kind", async () => {
    const service = show([]);
    fireEvent.click(await screen.findByRole("switch", { name: "Notify about acme/api" }));
    await vi.waitFor(() =>
      expect(service.watch).toHaveBeenCalledWith(repository, allKinds, false),
    );
  });

  it("drops one kind at a time", async () => {
    const watch = {
      repository,
      kinds: allKinds,
      includeOwn: false,
      checkedAt: null,
      error: null,
    };
    const service = show([watch]);
    fireEvent.click(await screen.findByRole("button", { name: /Options for/ }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "Merged" }));
    await vi.waitFor(() =>
      expect(service.watch).toHaveBeenCalledWith(
        repository,
        allKinds.filter((kind) => kind !== "merged"),
        false,
      ),
    );
  });

  it("clears every kind without turning the repository off", async () => {
    const watch = {
      repository,
      kinds: allKinds,
      includeOwn: true,
      checkedAt: null,
      error: null,
    };
    const service = show([watch]);
    fireEvent.click(await screen.findByRole("button", { name: /Options for/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Clear all" }));
    await vi.waitFor(() =>
      expect(service.watch).toHaveBeenCalledWith(repository, [], true),
    );
  });
});
