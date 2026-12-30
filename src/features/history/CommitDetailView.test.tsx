// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CommitDetailView } from "./CommitDetailView";

afterEach(cleanup);

describe("CommitDetailView", () => {
  it("says who committed what", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <CommitDetailView
          repository={{ provider: "github", id: "1", fullName: "a/b" }}
          sha="abcdef1234567890"
          load={() =>
            Promise.resolve({
              message: "Fix bug",
              author: "kim",
              avatarUrl: null,
              committedAt: "2020-01-01T00:00:00Z",
              files: [],
            })
          }
        />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("kim")).toBeTruthy();
    expect(screen.getByText("0 files", { exact: false })).toBeTruthy();
    expect(screen.queryByText(/comment/)).toBeNull();
    expect(screen.getByText("abcdef123456", { exact: false })).toBeTruthy();
  });
});
