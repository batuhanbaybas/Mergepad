import { background } from "../CodeCells";
import type { ChangedFile } from "../changedFile";
import type { DiffLine } from "../parsePatch";
import { anchorFor, isOnLine } from "./anchor";
import { CommentThread, groupThreads } from "./CommentThread";
import { CommentForm } from "./CommentForm";
import type { LineReview } from "./types";
import type { Focus } from "./useCommentNav";

export const draftKey = (file: ChangedFile, line: DiffLine) =>
  `${file.path}:${line.position}`;

const lineLabel = (line?: DiffLine) =>
  line && (line.newNumber ? `R${line.newNumber}` : `L${line.oldNumber}`);

interface Props {
  file: ChangedFile;
  lines: (DiffLine | undefined)[];
  review: LineReview;
  columns: number;
  focus?: Focus | null;
}

/** The row under a line holding its comments and open forms. */
export function LineThread({ file, lines, review, columns, focus }: Props) {
  // An unchanged line is on both sides of a split row.
  const present = [...new Set(lines.filter((line) => line !== undefined))];
  const comments = review.comments.filter(
    (c) => c.path === file.path && present.some((line) => isOnLine(c, line)),
  );
  const open = present.filter((l) => review.drafts.has(draftKey(file, l)));
  if (comments.length === 0 && open.length === 0) return null;
  const commented =
    open[0] ?? present.find((l) => comments.some((c) => isOnLine(c, l)));

  return (
    <tr>
      <td
        colSpan={columns}
        // Starts where the code does: after two number columns, or one.
        // It carries on the color of its line, so the card does not sit in a band.
        className={`py-2 pr-3 font-sans whitespace-normal ${columns === 3 ? "pl-24" : "pl-12"} ${background(commented)}`}
      >
        <div className="flex max-w-3xl flex-col gap-2">
          {groupThreads(comments).map((group, index) => (
            <CommentThread
              key={group[0].thread?.root ?? index}
              comments={group}
              line={lineLabel(present.find((l) => isOnLine(group[0], l)))}
              review={review}
              focus={focus}
              // Commit comments are not threaded: replying adds one more.
              onReplyOnLine={() => {
                const line = present.find((l) => isOnLine(group[0], l));
                if (!line) return;
                const key = draftKey(file, line);
                review.setDraft(key, review.drafts.get(key) ?? "");
              }}
            />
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
