// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HistoryList } from "./HistoryList";
import type { HistoryEntry } from "./historyService";

function show(load: () => Promise<HistoryEntry[]>, onSelect = vi.fn()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <HistoryList
        queryKey={["test"]}
        note="Commits"
        load={load}
        onSelect={onSelect}
      />
    </QueryClientProvider>,
  );
  return onSelect;
}

afterEach(cleanup);

describe("HistoryList", () => {
  it("opens an entry inside the app", async () => {
    const to = { type: "commit", sha: "abc1234" } as const;
    const onSelect = show(() =>
      Promise.resolve([{ key: "1", title: "Fix bug", detail: "kim", to }]),
    );
    fireEvent.click(await screen.findByRole("button", { name: /Fix bug/ }));
    expect(onSelect).toHaveBeenCalledWith(to);
  });

  it("explains failures", async () => {
    show(() => Promise.reject({ kind: "network" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Could not reach",
    );
  });
});
