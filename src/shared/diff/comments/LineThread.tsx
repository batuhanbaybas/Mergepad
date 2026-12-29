import type { ChangedFile } from "../changedFile";
import type { DiffLine } from "../parsePatch";
import { anchorFor, isOnLine } from "./anchor";
import { LineCommentCard } from "./CommentCard";
import { CommentForm } from "./CommentForm";
import type { LineReview } from "./types";

export const draftKey = (file: ChangedFile, line: DiffLine) =>
  `${file.path}:${line.position}`;

interface Props {
  file: ChangedFile;
  lines: (DiffLine | undefined)[];
  review: LineReview;
  columns: number;
}

/** The row under a line holding its comments and open forms. */
export function LineThread({ file, lines, review, columns }: Props) {
  // An unchanged line is on both sides of a split row.
  const present = [...new Set(lines.filter((line) => line !== undefined))];
  const comments = review.comments.filter(
    (c) => c.path === file.path && present.some((line) => isOnLine(c, line)),
  );
  const open = present.filter((l) => review.drafts.has(draftKey(file, l)));
  if (comments.length === 0 && open.length === 0) return null;

  return (
    <tr>
      <td colSpan={columns} className="border-y bg-muted/30 p-3 font-sans whitespace-normal">
        <div className="flex max-w-3xl flex-col gap-2">
          {comments.map((comment, index) => (
            <LineCommentCard key={index} comment={comment} />
          ))}
          {open.map((line) => {
            const key = draftKey(file, line);
            const text = review.drafts.get(key) ?? "";
            return (
              <CommentForm
                key={key}
                destination={review.destination}
                text={text}
                onChange={(next) => review.setDraft(key, next)}
                onCancel={() => review.setDraft(key, null)}
                onSubmit={async () => {
                  await review.add(anchorFor(file, line), text);
                  review.setDraft(key, null);
                }}
              />
            );
          })}
        </div>
      </td>
    </tr>
  );
}
