import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/atoms/card";
import { errorMessage } from "@/shared/errors/commandError";
import type { ChangedFile } from "./changedFile";
import { CommentThread, groupThreads } from "./comments/CommentThread";
import { CommentNav } from "./comments/CommentNav";
import { countByPath, orderComments } from "./comments/orderComments";
import type { LineComment, LineReview } from "./comments/types";
import { useCommentNav } from "./comments/useCommentNav";
import { DiffTable } from "./DiffTable";
import { DiffToolbar } from "./DiffToolbar";
import { FilePanel } from "./FilePanel";
import { buildTree, treeOrder } from "./buildTree";
import { useFileKeys } from "./useFileKeys";
import { useViewSettings } from "./useViewSettings";

const none: LineComment[] = [];

/** A read-only, editor-like view of changed files. */
export function DiffViewer(props: {
  files: ChangedFile[];
  review?: LineReview;
  /** Raise it to jump to the first comment. */
  showComments?: number;
}) {
  const { files, review, showComments = 0 } = props;
  const settings = useViewSettings();
  const [filter, setFilter] = useState("");
  const order = useMemo(() => treeOrder(buildTree(files)), [files]);
  const [selected, setSelected] = useState(() => order[0] ?? 0);
  const nodes = useMemo(() => buildTree(files, filter), [files, filter]);

  const position = order.indexOf(selected);
  const step = useCallback(
    (by: 1 | -1) =>
      setSelected((current) => order[order.indexOf(current) + by] ?? current),
    [order],
  );
  useFileKeys(step);

  const comments = review?.comments;
  const placed = useMemo(
    () => orderComments(files, order, comments ?? none),
    [files, order, comments],
  );
  const counts = useMemo(() => countByPath(comments ?? none), [comments]);
  const nav = useCommentNav(placed, setSelected);
  // Each request is served once, however often the comments reload.
  const served = useRef(0);
  useEffect(() => {
    if (showComments === served.current) return;
    served.current = showComments;
    nav.jump(0);
  }, [showComments, nav]);

  const file = files[selected] ?? files[0];
  if (!file) return null;
  // Side by side needs more width before the file list can sit beside it.
  const split = settings.mode === "split";
  const beside = split
    ? "xl:grid-cols-[15rem_minmax(0,1fr)] xl:grid-rows-[minmax(0,1fr)]"
    : "md:grid-cols-[17rem_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]";
  const layout = settings.showFiles
    ? `grid-rows-[auto_minmax(0,1fr)] ${beside}`
    : "grid-rows-[minmax(0,1fr)]";

  return (
    <Card
      className={`grid min-h-64 flex-1 gap-0 overflow-hidden py-0 ${layout}`}
    >
      {settings.showFiles && (
        <FilePanel
          nodes={nodes}
          files={files}
          selected={selected}
          onSelect={setSelected}
          counts={counts}
          comments={placed}
          currentComment={nav.current}
          onJump={nav.jump}
          filter={filter}
          onFilter={setFilter}
          className={
            split
              ? "xl:max-h-none xl:border-r xl:border-b-0"
              : "md:max-h-none md:border-r md:border-b-0"
          }
        />
      )}
      <div className="flex min-h-0 min-w-0 flex-col">
        <DiffToolbar
          file={file}
          position={position + 1}
          count={files.length}
          onStep={step}
          settings={settings}
        >
          <CommentNav
            total={placed.filter((item) => item.fileIndex !== undefined).length}
            current={nav.current}
            onJump={nav.jump}
          />
        </DiffToolbar>
        {review?.loadError != null && (
          <p role="alert" className="border-b px-3 py-1.5 text-xs text-destructive">
            Comments could not be loaded. {errorMessage(review.loadError)}
          </p>
        )}
        {/* Keyed so that every file opens scrolled to its top. */}
        <div key={file.path} className="min-h-0 flex-1 overflow-auto">
          {file.patch ? (
            <DiffTable
              file={file}
              review={review}
              focus={nav.focus}
              patch={file.patch}
              mode={settings.mode}
              wrap={settings.wrap}
            />
          ) : (
            <div className="flex max-w-3xl flex-col gap-2 p-3">
              <p className="text-xs text-muted-foreground">
                No preview: the file is binary or too large.
              </p>
              {review &&
                groupThreads(
                  review.comments.filter((c) => c.path === file.path),
                ).map((group, index) => (
                  <CommentThread
                    key={group[0].thread?.root ?? index}
                    comments={group}
                    review={review}
                    focus={nav.focus}
                  />
                ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
