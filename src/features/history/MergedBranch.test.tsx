// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MergedBranch } from "./MergedBranch";

function show(change: { sha?: string; isProtected?: boolean } = {}) {
  const branch = {
    name: "fix",
    sha: "abc",
    isProtected: false,
    isDefault: false,
    ...change,
  };
  const entry = { key: "fix", title: "fix", detail: "", branch };
  const service = {
    list: vi.fn().mockResolvedValue([entry]),
    remove: vi.fn().mockResolvedValue(undefined),
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MergedBranch
        repository={{ provider: "github", id: "1", fullName: "a/b" }}
        name="fix"
        head="abc"
        service={service}
      />
    </QueryClientProvider>,
  );
  return service;
}

const offer = () => screen.queryByRole("button", { name: "Delete branch fix" });

afterEach(cleanup);

describe("MergedBranch", () => {
  it("deletes the merged branch when asked", async () => {
    const service = show();
    const button = await screen.findByRole("button", {
      name: "Delete branch fix",
    });
    expect(service.remove).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(await screen.findByText(/To bring it back/)).toBeTruthy();
  });

  it("leaves a protected branch alone", async () => {
    show({ isProtected: true });
    expect(await screen.findByText(/is protected/)).toBeTruthy();
    expect(offer()).toBeNull();
  });

  it("does not offer a branch that has newer commits", async () => {
    const service = show({ sha: "def" });
    await vi.waitFor(() => expect(service.list).toHaveBeenCalled());
    await new Promise((done) => setTimeout(done, 20));
    expect(offer()).toBeNull();
  });
});
