// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Repository } from "@/features/repositories";
import { OverviewView } from "./OverviewView";
import type { Overview } from "./types";

afterEach(cleanup);

const repository = (name: string): Repository => ({
  provider: "github",
  host: "github.com",
  id: name,
  fullName: `acme/${name}`,
  url: `https://github.com/acme/${name}`,
  isPrivate: true,
  description: null,
});

const targets = ["api", "docs", "web"].map((name) => ({
  repository: repository(name),
  watched: true,
}));

const summaries: Record<string, Overview> = {
  api: {
    open: 7,
    more: false,
    unchecked: 0,
    others: [
      {
        number: 7,
        title: "Bump the version",
        author: "me",
        updatedAt: "2026-12-29T00:00:00Z",
        mine: true,
        avatarUrl: null,
        sourceBranch: "fix",
        targetBranch: "main",
        isDraft: false,
      },
    ],
    waiting: [
      {
        number: 42,
        title: "Add rate limiting",
        author: "ada",
        updatedAt: "2026-12-30T00:00:00Z",
        reason: "reviewRequested",
        avatarUrl: null,
        sourceBranch: "fix",
        targetBranch: "main",
        isDraft: false,
      },
    ],
  },
  docs: { open: 2, more: false, unchecked: 0, waiting: [], others: [] },
};

function show(onOpenRequest = vi.fn()) {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <OverviewView
        targets={targets}
        mentions={[]}
        service={{
          load: async ({ id }) => {
            const found = summaries[id];
            if (!found) throw { kind: "forbidden" };
            return found;
          },
        }}
        onOpenRepository={vi.fn()}
        onOpenRequest={onOpenRequest}
        onOpenMention={vi.fn()}
      />
    </QueryClientProvider>,
  );
}

describe("OverviewView", () => {
  it("shows what waits and opens it", async () => {
    const onOpenRequest = vi.fn();
    show(onOpenRequest);
    fireEvent.click(await screen.findByText("Add rate limiting"));
    expect(onOpenRequest).toHaveBeenCalledWith(
      expect.objectContaining({ repository: targets[0].repository }),
      42,
    );
    expect(screen.getByText("1 thing needs you")).toBeTruthy();
  });

  it("lists the other open requests and opens them", async () => {
    const onOpenRequest = vi.fn();
    show(onOpenRequest);
    fireEvent.click(await screen.findByText("Bump the version"));
    expect(onOpenRequest).toHaveBeenCalledWith(
      expect.objectContaining({ repository: targets[0].repository }),
      7,
    );
  });

  it("does not call a repository it could not read clear", async () => {
    show();
    await screen.findByText(/permission/);
    const card = (name: string) =>
      screen.getByRole("button", { name: new RegExp(`^${name}`, "i") })
        .textContent;
    expect(card("docs")).toContain("All clear");
    expect(card("web")).not.toContain("All clear");
  });
});
