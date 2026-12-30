// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InboxAlerts } from "./InboxAlerts";

const entry = (id: string) => ({
  id,
  read: false,
  repository: {
    provider: "github" as const,
    host: "github.com",
    id: "1",
    fullName: "acme/api",
    url: "https://x.test/acme/api",
    isPrivate: false,
    description: null,
  },
  activity: {
    kind: "merged" as const,
    number: 1,
    title: id,
    actor: "kim",
    at: 1,
    branch: null,
  },
});

afterEach(cleanup);

describe("InboxAlerts", () => {
  it("announces only what arrives after the first load", async () => {
    let entries = [entry("old")];
    const service = {
      load: vi.fn(async () => ({ watches: [], entries })),
      watch: vi.fn(),
      markRead: vi.fn().mockResolvedValue(undefined),
      remove: vi.fn(),
      checkNow: vi.fn(),
    };
    const client = new QueryClient();
    const onOpen = vi.fn();
    render(
      <QueryClientProvider client={client}>
        <InboxAlerts onOpen={onOpen} onShowAll={vi.fn()} service={service} />
      </QueryClientProvider>,
    );
    await vi.waitFor(() => expect(service.load).toHaveBeenCalled());
    await vi.waitFor(() => expect(client.isFetching()).toBe(0));
    expect(screen.queryByText("old")).toBeNull();

    entries = [entry("new"), entry("old")];
    await client.invalidateQueries();
    fireEvent.click(await screen.findByText("new"));
    expect(screen.queryByText("old")).toBeNull();
    expect(onOpen).toHaveBeenCalled();
    await vi.waitFor(() =>
      expect(service.markRead).toHaveBeenCalledWith(["new"]),
    );
  });
});
