// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProviderRepositories } from "./ProviderRepositories";
import type { Repository } from "./types";

const repository: Repository = {
  provider: "github",
  host: "github.com",
  id: "1",
  fullName: "acme/api",
  url: "https://github.com/acme/api",
  isPrivate: true,
  description: null,
};

function show(load: () => Promise<Repository[]>, onOpen = vi.fn()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ProviderRepositories
        provider="github"
        title="GitHub"
        load={load}
        currentKey=""
        onOpen={onOpen}
      />
    </QueryClientProvider>,
  );
  return onOpen;
}

afterEach(cleanup);

describe("ProviderRepositories", () => {
  it("opens a repository with one click", async () => {
    const onOpen = show(() => Promise.resolve([repository]));
    fireEvent.click(await screen.findByRole("button", { name: /api/ }));
    expect(onOpen).toHaveBeenCalledWith(repository);
  });

  it("explains a missing token", async () => {
    show(() =>
      Promise.reject({ kind: "notConfigured", variable: "GITHUB_TOKEN" }),
    );
    expect((await screen.findByRole("alert")).textContent).toContain(
      "GITHUB_TOKEN",
    );
  });

  it("shows the empty state", async () => {
    show(() => Promise.resolve([]));
    expect(await screen.findByText(/No repositories found/)).toBeTruthy();
  });
});
