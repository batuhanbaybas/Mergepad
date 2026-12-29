// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Repository } from "./types";
import { useRepositorySelection } from "./useRepositorySelection";

const repository: Repository = {
  provider: "github",
  host: "github.com",
  id: "1",
  fullName: "a/b",
  url: "https://github.com/a/b",
  isPrivate: false,
  description: null,
};

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("useRepositorySelection", () => {
  it("keeps separate components in step", () => {
    const sidebar = renderHook(() => useRepositorySelection());
    const page = renderHook(() => useRepositorySelection());

    act(() => sidebar.result.current.open(repository));
    expect(page.result.current.selected?.fullName).toBe("a/b");

    act(() => page.result.current.remove(repository));
    expect(sidebar.result.current.selected).toBeNull();
  });
});
