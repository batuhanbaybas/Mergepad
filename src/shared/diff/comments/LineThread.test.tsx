// @vitest-environment jsdom
import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DiffTable } from "../DiffTable";
import type { LineReview } from "./types";

const file = {
  path: "a.ts",
  previousPath: null,
  status: "modified" as const,
  additions: 1,
  deletions: 0,
  patch: "@@ -1 +1,2 @@\n one\n+two",
};

function Harness({ add }: { add: LineReview["add"] }) {
  const [drafts, setDrafts] = useState(new Map<string, string>());
  const review: LineReview = {
    destination: "GitHub",
    comments: [],
    loadError: null,
    drafts,
    setDraft: (key, text) =>
      setDrafts(new Map(text === null ? [] : [[key, text]])),
    add,
  };
  return (
    <DiffTable file={file} patch={file.patch} mode="unified" wrap review={review} />
  );
}

afterEach(cleanup);

describe("line comments in a diff", () => {
  it("posts only after the button is pressed", async () => {
    const add = vi.fn(() => Promise.resolve());
    render(<Harness add={add} />);
    fireEvent.click(screen.getByRole("button", { name: "Comment on line 2" }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Why?" },
    });
    expect(add).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Post comment to GitHub" }),
    );
    expect(add).toHaveBeenCalledWith(
      { path: "a.ts", oldPath: "a.ts", oldLine: null, newLine: 2, position: 2 },
      "Why?",
    );
    await vi.waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  });

  it("keeps the text when posting fails", async () => {
    render(<Harness add={() => Promise.reject({ kind: "forbidden" })} />);
    fireEvent.click(screen.getByRole("button", { name: "Comment on line 2" }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Why?" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Post comment/ }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "permission",
    );
    expect(screen.getByRole<HTMLTextAreaElement>("textbox").value).toBe("Why?");
  });
});
