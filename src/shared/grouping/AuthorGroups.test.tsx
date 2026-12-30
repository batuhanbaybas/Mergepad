// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AuthorGroups } from "./AuthorGroups";

afterEach(cleanup);

describe("AuthorGroups", () => {
  it("groups by author in order of first appearance, with counts", () => {
    const items = [
      { id: 1, who: "Kim" },
      { id: 2, who: "Ada" },
      { id: 3, who: "Kim" },
    ];
    render(
      <AuthorGroups
        items={items}
        noun="commit"
        authorOf={(item) => ({ name: item.who })}
        renderRow={(item) => <li key={item.id}>change {item.id}</li>}
      />,
    );
    const groups = screen.getAllByRole("group");
    expect(groups.map((g) => g.querySelector("summary")?.textContent)).toEqual([
      expect.stringContaining("Kim2 commits"),
      expect.stringContaining("Ada1 commit"),
    ]);
    expect(groups[0].textContent).toContain("change 3");
  });
});
