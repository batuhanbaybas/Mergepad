import { describe, expect, it } from "vitest";
import { timeAgo } from "./timeAgo";

const now = Date.parse("2026-12-29T12:00:00Z");

describe("timeAgo", () => {
  it("picks the largest fitting unit", () => {
    expect(timeAgo("2026-12-29T10:00:00Z", now)).toBe("2 hours ago");
    expect(timeAgo("2026-12-28T12:00:00Z", now)).toBe("yesterday");
    expect(timeAgo("2026-12-29T11:59:50Z", now)).toBe("just now");
    expect(timeAgo("", now)).toBe("");
  });
});
