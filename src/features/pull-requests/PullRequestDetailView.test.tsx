// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PullRequestDetailView } from "./PullRequestDetailView";
import type { PullRequestDetail } from "./types";

const detail: PullRequestDetail = {
  summary: {
    number: 3,
    title: "Fix login",
    url: "https://github.com/acme/api/pull/3",
    author: "kim",
    isDraft: false,
    updatedAt: "2026-12-01T00:00:00Z",
    sourceBranch: "fix",
    targetBranch: "main",
    reviewers: [],
  },
  description:
    'Why **it** matters <script>x</script> ![pixel](https://t.example/p.png)',
  files: [
    {
      path: "src/login.ts",
      previousPath: null,
      status: "modified",
      additions: 1,
      deletions: 0,
      patch: "+const limit = 5;",
    },
  ],
  comments: [],
  state: "open" as const,
  diffRefs: null,
};

async function show() {
  const client = new QueryClient();
  const view = render(
    <QueryClientProvider client={client}>
      <PullRequestDetailView
        repository={{ provider: "github", id: "1", fullName: "acme/api" }}
        number={3}
        load={() => Promise.resolve(detail)}
      />
    </QueryClientProvider>,
  );
  await screen.findByText("Fix login");
  return view.container;
}

afterEach(cleanup);

describe("PullRequestDetailView", () => {
  it("renders markdown without raw HTML or remote images", async () => {
    const container = await show();
    expect(screen.getByText("it").tagName).toBe("STRONG");
    expect(container.querySelector("script, img, a[href]")).toBeNull();
  });

  it("shows the diff and switches to side by side", async () => {
    const container = await show();
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Files (1)" }));
    expect(container.querySelector("table")?.textContent).toContain(
      "+const limit = 5;",
    );
    fireEvent.click(screen.getByRole("button", { name: "Split" }));
    expect(container.querySelector("table")?.dataset.mode).toBe("split");
  });
});
