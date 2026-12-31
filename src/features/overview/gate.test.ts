import { describe, expect, it, vi } from "vitest";
import { createGate } from "./gate";

const limit = { kind: "rateLimited", retryAfterSecs: 30 };

describe("createGate", () => {
  it("runs one task at a time in a lane", async () => {
    const gate = createGate();
    let finish = () => {};
    const first = gate("github", () => new Promise<void>((r) => (finish = r)));
    const second = vi.fn(async () => {});
    const waiting = gate("github", second);
    await gate("gitlab", async () => {});
    expect(second).not.toHaveBeenCalled();
    finish();
    await Promise.all([first, waiting]);
    expect(second).toHaveBeenCalledOnce();
  });

  it("asks nothing more until a rate limit has passed", async () => {
    let time = 0;
    const gate = createGate(() => time);
    await expect(gate("github", () => Promise.reject(limit))).rejects.toBe(
      limit,
    );
    const task = vi.fn(async () => "ok");
    await expect(gate("github", task)).rejects.toBe(limit);
    expect(task).not.toHaveBeenCalled();
    time = 30_000;
    await expect(gate("github", task)).resolves.toBe("ok");
  });
});
