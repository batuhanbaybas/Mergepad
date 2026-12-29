// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { HistoryList } from "./HistoryList";
import type { HistoryEntry } from "./historyService";

function show(load: () => Promise<HistoryEntry[]>) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <HistoryList
        kind="commits"
        repository={{ provider: "github", id: "1", fullName: "a/b", url: "" }}
        load={load}
      />
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("HistoryList", () => {
  it("lists entries", async () => {
    show(() =>
      Promise.resolve([{ key: "1", title: "Fix bug", detail: "kim" }]),
    );
    expect(await screen.findByText("Fix bug")).toBeTruthy();
  });

  it("explains failures", async () => {
    show(() => Promise.reject({ kind: "network" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Could not reach",
    );
  });
});
