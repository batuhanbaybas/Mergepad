// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { getTheme, setTheme } from "./theme";

describe("theme", () => {
  it("applies and remembers the choice", () => {
    setTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(getTheme()).toBe("dark");
    setTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
