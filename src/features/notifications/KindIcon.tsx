import {
  AtSign,
  CircleCheck,
  CircleX,
  Eye,
  FileWarning,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  MessageSquare,
  UserPlus,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { kindLabels, type Kind } from "./types";

const looks: Record<Kind, [LucideIcon, string]> = {
  reviewRequested: [Eye, "bg-amber-500/15 text-amber-600 dark:text-amber-300"],
  mentioned: [AtSign, "bg-blue-500/15 text-blue-600 dark:text-blue-300"],
  assigned: [UserPlus, "bg-blue-500/15 text-blue-600 dark:text-blue-300"],
  changesRequested: [
    FileWarning,
    "bg-rose-500/15 text-rose-600 dark:text-rose-300",
  ],
  approved: [
    CircleCheck,
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  ],
  commented: [MessageSquare, "bg-muted text-foreground"],
  opened: [GitPullRequest, "bg-muted text-foreground"],
  newCommits: [GitCommitHorizontal, "bg-muted text-foreground"],
  pushed: [Upload, "bg-muted text-foreground"],
  merged: [GitMerge, "bg-violet-500/15 text-violet-600 dark:text-violet-300"],
  closed: [CircleX, "bg-muted text-muted-foreground"],
};

/** What happened, recognisable before reading. */
export function KindIcon({ kind }: { kind: Kind }) {
  const [Icon, tone] = looks[kind];
  return (
    <span
      title={kindLabels[kind]}
      className={`grid size-9 shrink-0 place-content-center rounded-full ${tone}`}
    >
      <Icon aria-hidden className="size-4" />
    </span>
  );
}
