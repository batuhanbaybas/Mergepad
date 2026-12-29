import type { MergeStatus } from "./mergeService";

export type Tone = "good" | "bad" | "waiting";

export function checksSummary(checks: MergeStatus["checks"]) {
  const count = (state: string) =>
    checks.filter((check) => check.state === state).length;
  const failed = count("failure");
  const pending = count("pending");

  if (checks.length === 0) return { tone: "good", text: "No checks" } as const;
  if (failed > 0) {
    const text = `${failed} of ${checks.length} checks failed`;
    return { tone: "bad", text } as const;
  }
  if (pending > 0) {
    const text = `${pending} of ${checks.length} checks still running`;
    return { tone: "waiting", text } as const;
  }
  return { tone: "good", text: "All checks have passed" } as const;
}

export const mergeabilitySummary: Record<
  MergeStatus["mergeability"],
  { tone: Tone; text: string }
> = {
  ready: { tone: "good", text: "No conflicts with base branch" },
  conflicts: { tone: "bad", text: "Conflicts with base branch" },
  blocked: { tone: "bad", text: "Blocked by branch rules" },
  behind: { tone: "waiting", text: "Behind the base branch" },
  draft: { tone: "waiting", text: "Still a draft" },
  checking: { tone: "waiting", text: "Checking for conflicts…" },
};
