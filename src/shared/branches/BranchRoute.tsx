import { ArrowRight, GitBranch } from "lucide-react";

const chip = "min-w-0 truncate rounded-md border px-2 py-0.5 font-mono";

/** Which branch goes into which; the one being changed stands out. */
export function BranchRoute(props: { source: string; target: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-xs">
      <GitBranch className="size-3.5 shrink-0 text-muted-foreground" />
      <span className={`${chip} bg-muted`} title={`From ${props.source}`}>
        {props.source}
      </span>
      <ArrowRight className="size-4 shrink-0" aria-hidden />
      <span className="sr-only">into</span>
      <span
        className={`${chip} max-w-48 shrink-0 border-blue-500/40 bg-blue-500/15 font-semibold text-blue-700 dark:text-blue-300`}
        title={`Into ${props.target}`}
      >
        {props.target}
      </span>
    </span>
  );
}
