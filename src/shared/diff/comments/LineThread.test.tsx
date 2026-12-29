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

interface Extra {
  comments?: LineReview["comments"];
  reply?: LineReview["reply"];
  setResolved?: LineReview["setResolved"];
}

function Harness({ add, ...extra }: { add: LineReview["add"] } & Extra) {
  const [drafts, setDrafts] = useState(new Map<string, string>());
  const review: LineReview = {
    destination: "GitHub",
    comments: extra.comments ?? [],
    loadError: null,
    drafts,
    setDraft: (key, text) =>
      setDrafts(new Map(text === null ? [] : [[key, text]])),
    add,
    reply: extra.reply ?? (() => Promise.resolve()),
    setResolved: extra.setResolved ?? (() => Promise.resolve()),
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

  it("replies to and resolves a thread", async () => {
    const thread = { id: "T1", root: "7", resolved: false };
    const reply = vi.fn(() => Promise.resolve());
    const setResolved = vi.fn(() => Promise.resolve());
    const comment = {
      author: "alex",
      avatarUrl: null,
      body: "Why?",
      createdAt: "",
      path: "a.ts",
      side: "new" as const,
      line: 2,
      position: null,
      thread,
    };
    render(
      <Harness
        add={vi.fn()}
        comments={[comment]}
        reply={reply}
        setResolved={setResolved}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Write a reply" }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Because" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Reply on GitHub" }));
    expect(reply).toHaveBeenCalledWith(thread, "Because");
    fireEvent.click(
      screen.getByRole("button", { name: "Resolve" }),
    );
    expect(setResolved).toHaveBeenCalledWith(thread, true);
    await vi.waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  });

  it("folds a conversation and opens it again", () => {
    const comment = {
      author: "alex",
      avatarUrl: null,
      body: "Why?",
      createdAt: "",
      path: "a.ts",
      side: "new" as const,
      line: 2,
      position: null,
      thread: null,
    };
    render(<Harness add={vi.fn()} comments={[comment]} />);
    const header = screen.getByRole("button", { name: /Comment on line R2/ });
    fireEvent.click(header);
    expect(screen.queryByText("Write a reply")).toBeNull();
    expect(header.textContent).toContain("1 comment");
    fireEvent.click(header);
    expect(screen.getByText("Write a reply")).toBeTruthy();
  });
});
