import { describe, expect, it } from "vitest";
import { activeSection } from "./sections";

describe("activeSection", () => {
  it("keeps the section highlighted on detail screens", () => {
    expect(activeSection("/commits/abc1234")).toBe("commits");
    expect(activeSection("/pull-requests/7")).toBe("pulls");
    expect(activeSection("/pull-requests", "branches")).toBe("branches");
    expect(activeSection("/")).toBeUndefined();
  });
});
