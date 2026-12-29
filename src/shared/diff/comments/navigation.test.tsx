// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DiffViewer } from "../DiffViewer";
import type { LineComment, LineReview } from "./types";

const file = (path: string) => ({
  path,
  previousPath: null,
  status: "modified" as const,
  additions: 2,
  deletions: 0,
  patch: "@@ -0,0 +1,2 @@\n+one\n+two",
});
const files = [file("a.ts"), file("b.ts")];

const comment = (path: string, line: number, body: string): LineComment => ({
  author: "kim",
  avatarUrl: null,
  body,
  createdAt: "",
  path,
  side: "new",
  line,
  position: null,
  thread: { id: body, root: body, resolved: false },
});
// Two on the same line, one further down, one in another file.
const comments = [
  comment("a.ts", 1, "first"),
  comment("a.ts", 1, "second"),
  comment("a.ts", 2, "third"),
  comment("b.ts", 1, "fourth"),
];

const review = (list: LineComment[]): LineReview => ({
  destination: "GitHub",
  comments: list,
  loadError: null,
  drafts: new Map(),
  setDraft: () => {},
  add: () => Promise.resolve(),
  reply: () => Promise.resolve(),
  setResolved: () => Promise.resolve(),
});

const focused = () =>
  document.querySelector("article[aria-current=true]")?.textContent;
const next = () =>
  fireEvent.click(screen.getByRole("button", { name: "Next comment" }));
const previous = () =>
  fireEvent.click(screen.getByRole("button", { name: "Previous comment" }));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("moving between comments", () => {
  it("visits every comment, across lines and files, and wraps around", () => {
    render(<DiffViewer files={files} review={review(comments)} />);
    for (const body of ["first", "second", "third", "fourth", "first"]) {
      next();
      expect(focused()).toContain(body);
    }
    previous();
    expect(focused()).toContain("fourth");
  });

  it("keeps its place when a comment changes after a reload", () => {
    const view = render(
      <DiffViewer files={files} review={review(comments)} />,
    );
    next();
    next();
    const resolved = comments.map((c) =>
      c.body === "second"
        ? { ...c, thread: { id: c.body, root: c.body, resolved: true } }
        : { ...c },
    );
    view.rerender(<DiffViewer files={files} review={review(resolved)} />);
    next();
    expect(focused()).toContain("third");
  });
});
