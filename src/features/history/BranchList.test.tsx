// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BranchRow } from "./BranchRow";

const branch = { name: "fix", sha: "abc", isProtected: false, isDefault: false };

function show(change: Partial<typeof branch> = {}, onDelete = vi.fn()) {
  render(
    <ul>
      <BranchRow
        branch={{ ...branch, ...change }}
        onOpen={vi.fn()}
        onDelete={onDelete}
      />
    </ul>,
  );
  return onDelete;
}

const trash = () =>
  screen.getByRole("button", {
    name: "Delete branch fix",
  }) as HTMLButtonElement;

afterEach(cleanup);

describe("BranchRow", () => {
  it("deletes only after a confirmation", () => {
    const onDelete = show({}, vi.fn().mockResolvedValue(undefined));
    fireEvent.click(trash());
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete branch" }));
    expect(onDelete).toHaveBeenCalledOnce();
  });

  it("marks protected branches and does not offer to delete them", () => {
    show({ isProtected: true });
    expect(screen.getByText("Protected")).toBeTruthy();
    expect(trash().disabled).toBe(true);
  });

  it("keeps the default branch", () => {
    show({ isDefault: true });
    expect(trash().disabled).toBe(true);
  });
});
