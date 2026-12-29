import type { PlacedComment } from "./orderComments";

interface Props {
  items: PlacedComment[];
  current: number;
  onJump: (index: number) => void;
}

/** Every comment of the diff; choosing one opens it in the code. */
export function CommentList({ items, current, onJump }: Props) {
  if (items.length === 0) {
    return (
      <p className="px-3 py-2 text-xs text-muted-foreground">
        No comments on these changes yet.
      </p>
    );
  }
  return (
    <ul className="divide-y">
      {items.map(({ comment, fileIndex, position }, index) => (
        <li key={index}>
          <button
            type="button"
            aria-current={index === current}
            className="flex w-full flex-col gap-0.5 px-3 py-2 text-left text-xs hover:bg-accent aria-[current=true]:bg-accent"
            onClick={() => onJump(index)}
          >
            <span className="truncate font-mono text-muted-foreground" title={comment.path}>
              {comment.path.slice(comment.path.lastIndexOf("/") + 1)}
              {comment.line !== null && `:${comment.line}`}
              {fileIndex === undefined
                ? " · file not in this diff"
                : position === undefined && " · outdated"}
              {comment.thread?.resolved && " · resolved"}
            </span>
            <span className="font-semibold">{comment.author}</span>
            {/* Out of the diff there is nowhere to jump: show it all. */}
            <span className={fileIndex === undefined ? "break-words whitespace-pre-wrap" : "line-clamp-2 break-words"}>
              {comment.body}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
