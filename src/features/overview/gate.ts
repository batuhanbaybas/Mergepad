import { errorKind } from "@/shared/errors/commandError";

/** Used when the provider does not say how long to wait. */
const COOLDOWN_SECS = 60;

function waitSecs(error: unknown): number {
  const said =
    typeof error === "object" && error !== null && "retryAfterSecs" in error
      ? error.retryAfterSecs
      : null;
  return typeof said === "number" ? said : COOLDOWN_SECS;
}

/**
 * One request at a time per provider, and none while it says it has had too
 * many: every further one would only prolong that.
 */
export function createGate(now: () => number = Date.now) {
  const lanes = new Map<string, Promise<unknown>>();
  const limited = new Map<string, { until: number; error: unknown }>();

  return function run<T>(lane: string, task: () => Promise<T>): Promise<T> {
    const next = (lanes.get(lane) ?? Promise.resolve()).then(async () => {
      const limit = limited.get(lane);
      if (limit && now() < limit.until) throw limit.error;
      try {
        return await task();
      } catch (error) {
        if (errorKind(error) === "rateLimited") {
          limited.set(lane, { until: now() + waitSecs(error) * 1000, error });
        }
        throw error;
      }
    });
    lanes.set(
      lane,
      next.catch(() => undefined),
    );
    return next;
  };
}
