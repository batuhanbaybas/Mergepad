// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MergeBox } from "./MergeBox";
import type { MergeStatus } from "./mergeService";
import { detailSchema } from "./types";

const detail = detailSchema.parse({
  summary: {
    number: 3,
    title: "Fix",
    url: "https://x.test",
    author: "kim",
    isDraft: false,
    updatedAt: "",
    sourceBranch: "fix",
    targetBranch: "main",
    reviewers: [],
  },
  description: "",
  files: [],
  comments: [],
  diffRefs: { base: "b", start: "b", head: "h" },
});

function show(mergeability: MergeStatus["mergeability"], onEnded = vi.fn()) {
  const service = {
    status: vi.fn().mockResolvedValue({
      mergeability,
      checks: [{ name: "build", state: "success", detail: "" }],
    }),
    merge: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MergeBox
        repository={{ provider: "github", id: "1", fullName: "a/b" }}
        detail={detail}
        service={service}
        onEnded={onEnded}
      />
    </QueryClientProvider>,
  );
  return service;
}

const button = (name: string) =>
  screen.getByRole("button", { name }) as HTMLButtonElement;

afterEach(cleanup);

describe("MergeBox", () => {
  it("merges only after a confirmation", async () => {
    const service = show("ready");
    await screen.findByText("All checks have passed");
    fireEvent.click(button("Merge"));
    expect(service.merge).not.toHaveBeenCalled();
    fireEvent.click(button("Confirm merge"));
    expect(service.merge).toHaveBeenCalledWith(
      expect.anything(),
      3,
      "h",
      "merge",
    );
  });

  it("reports the end so the screen can be left", async () => {
    const onEnded = vi.fn();
    show("ready", onEnded);
    await screen.findByText("All checks have passed");
    fireEvent.click(button("Close"));
    fireEvent.click(button("Confirm close"));
    await vi.waitFor(() =>
      expect(onEnded).toHaveBeenCalledWith({
        number: 3,
        result: "closed",
        sourceBranch: "fix",
        head: "h",
      }),
    );
  });

  it("does not offer to merge a conflicting branch", async () => {
    show("conflicts");
    await screen.findByText("Conflicts with base branch");
    expect(button("Merge").disabled).toBe(true);
    expect(button("Close").disabled).toBe(false);
  });
});
