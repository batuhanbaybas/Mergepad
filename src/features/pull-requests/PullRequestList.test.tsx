// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PullRequestList } from "./PullRequestList";
import type { PullRequest } from "./types";

const pullRequest: PullRequest = {
  number: 3,
  title: "Fix login",
  url: "https://github.com/acme/api/pull/3",
  author: "kim",
  isDraft: true,
  updatedAt: "2026-12-01T00:00:00Z",
  sourceBranch: "fix",
  targetBranch: "main",
  reviewers: [],
};

const paged = (items: PullRequest[], hasNext = false) => () =>
  Promise.resolve({ items, hasNext });

function show(
  load: () => Promise<{ items: PullRequest[]; hasNext: boolean }>,
  onPage = vi.fn(),
  me?: string,
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PullRequestList
        repository={{ provider: "github", id: "1", fullName: "acme/api" }}
        load={load}
        me={me}
        page={1}
        onPage={onPage}
        onOpen={() => {}}
      />
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("PullRequestList", () => {
  it("lists open pull requests", async () => {
    show(paged([pullRequest]));
    expect(await screen.findByText("Fix login")).toBeTruthy();
    expect(screen.getByText("Draft")).toBeTruthy();
  });

  it("points out a review requested from the signed-in user", async () => {
    show(paged([{ ...pullRequest, reviewers: ["ada"] }]), vi.fn(), "ada");
    expect(await screen.findByText("Your review requested")).toBeTruthy();
  });

  it("shows the empty state", async () => {
    show(paged([]));
    expect(await screen.findByText("No open pull requests.")).toBeTruthy();
  });

  it("moves to the next page", async () => {
    const onPage = vi.fn();
    show(paged([pullRequest], true), onPage);
    fireEvent.click(await screen.findByRole("button", { name: "Next" }));
    expect(onPage).toHaveBeenCalledWith(2);
  });

  it("explains failures", async () => {
    show(() => Promise.reject({ kind: "forbidden" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "permission",
    );
  });
});
