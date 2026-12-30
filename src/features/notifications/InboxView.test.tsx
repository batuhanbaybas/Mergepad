// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InboxView } from "./InboxView";

const repository = {
  provider: "github" as const,
  host: "github.com",
  id: "1",
  fullName: "acme/api",
  url: "https://x.test/acme/api",
  isPrivate: false,
  description: null,
};

const entry = (id: string, number: number) => ({
  id,
  repository,
  read: true,
  activity: {
    kind: "merged" as const,
    number,
    title: id,
    actor: "kim",
    at: 1,
    branch: null,
  },
});

const other = { ...repository, fullName: "acme/web", url: "https://x.test/w" };

function show(entries = [entry("first", 1), entry("second", 2)]) {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  const service = {
    load: vi.fn().mockResolvedValue({
      watches: [],
      entries,
    }),
    watch: vi.fn(),
    markRead: vi.fn(),
    remove: vi.fn().mockResolvedValue(undefined),
    checkNow: vi.fn(),
  };
  const onOpen = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InboxView onOpen={onOpen} onSettings={vi.fn()} service={service} />
    </QueryClientProvider>,
  );
  return { service, onOpen };
}

afterEach(cleanup);

describe("InboxView selection", () => {
  it("deletes only what is ticked, without opening it", async () => {
    const { service, onOpen } = show();
    fireEvent.click(
      await screen.findByRole("checkbox", { name: /Select .*second/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete (1)" }));
    await vi.waitFor(() =>
      expect(service.remove).toHaveBeenCalledWith(["second"]),
    );
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("selects everything at once", async () => {
    show();
    fireEvent.click(
      await screen.findByRole("checkbox", { name: "Select all" }),
    );
    expect(screen.getByRole("button", { name: "Delete (2)" })).toBeTruthy();
  });

  it("can show only what is unread", async () => {
    show([entry("first", 1), { ...entry("second", 2), read: false }]);
    fireEvent.click(
      await screen.findByRole("button", { name: /^Unread \(/ }),
    );
    expect(screen.queryByText("first")).toBeNull();
    expect(screen.getByText("second")).toBeTruthy();
  });

  it("narrows the list, and select all, to one repository", async () => {
    show([entry("first", 1), { ...entry("second", 2), repository: other }]);
    fireEvent.click(await screen.findByRole("button", { name: /acme\/web/ }));
    expect(screen.queryByText("first")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all" }));
    expect(screen.getByRole("button", { name: "Delete (1)" })).toBeTruthy();
  });
});
