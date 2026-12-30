import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { Avatar } from "@/shared/comments/Avatar";
import { timeAgo } from "@/shared/format/timeAgo";

interface Props {
  sha: string;
  author: string;
  avatarUrl: string | null;
  committedAt: string;
  /** Size of the change and its comments. */
  children: ReactNode;
}

export function CommitMeta({ sha, author, avatarUrl, committedAt, children }: Props) {
  const [copied, setCopied] = useState(false);
  const Icon = copied ? Check : Copy;

  async function copy() {
    await navigator.clipboard.writeText(sha);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Avatar name={author} url={avatarUrl} />
        {author}
      </span>
      <time dateTime={committedAt} title={new Date(committedAt).toLocaleString()}>
        {timeAgo(committedAt)}
      </time>
      {children}
      <button
        type="button"
        aria-label="Copy commit id"
        title={copied ? "Copied" : "Copy the full commit id"}
        className="flex cursor-pointer items-center gap-1 font-mono hover:text-foreground"
        onClick={() => void copy()}
      >
        {sha.slice(0, 12)}
        <Icon className="size-3" />
      </button>
    </div>
  );
}
