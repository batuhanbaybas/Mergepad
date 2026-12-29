import type { ReactNode } from "react";
import { timeAgo } from "@/shared/format/timeAgo";
import { Markdown } from "@/shared/markdown/Markdown";
import { Avatar } from "./Avatar";

interface Props {
  author: string;
  avatarUrl: string | null;
  createdAt: string;
  body: string;
  /** Next to the name: a verdict or a file position. */
  children?: ReactNode;
  /** A reply: its text hangs on a line under the avatar. */
  reply?: boolean;
}

/** Who said what, and when. */
export function CommentBody(props: Props) {
  const { author, avatarUrl, createdAt, body, children } = props;
  const when = timeAgo(createdAt);

  return (
    <div className="flex flex-col gap-1.5 font-sans">
      <div className="flex items-center gap-2.5">
        <Avatar name={author} url={avatarUrl} />
        <p className="flex min-w-0 flex-wrap items-center gap-x-2 text-sm">
          <span className="font-semibold">{author}</span>
          {when && (
            <time
              dateTime={createdAt}
              title={new Date(createdAt).toLocaleString()}
              className="text-xs text-muted-foreground"
            >
              {when}
            </time>
          )}
          {children}
        </p>
      </div>
      {body && (
        <div className={props.reply ? "ml-3.5 border-l pl-6" : ""}>
          <Markdown text={body} />
        </div>
      )}
    </div>
  );
}
