import { CircleCheck, CircleDashed, CircleMinus, CircleX } from "lucide-react";
import type { Tone } from "./mergeSummary";

const icons = {
  good: [CircleCheck, "text-green-600 dark:text-green-400"],
  bad: [CircleX, "text-destructive"],
  waiting: [CircleDashed, "text-amber-600 dark:text-amber-400"],
  neutral: [CircleMinus, "text-muted-foreground"],
} as const;

export function StatusIcon({ tone }: { tone: Tone | "neutral" }) {
  const [Icon, color] = icons[tone];
  return <Icon aria-hidden className={`size-4 shrink-0 ${color}`} />;
}
