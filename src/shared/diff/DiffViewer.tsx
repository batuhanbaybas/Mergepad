import { useCallback, useMemo, useState } from "react";
import { Card } from "@/components/ui/atoms/card";
import { errorMessage } from "@/shared/errors/commandError";
import type { ChangedFile } from "./changedFile";
import type { LineReview } from "./comments/types";
import { DiffTable } from "./DiffTable";
import { DiffToolbar } from "./DiffToolbar";
import { FilePanel } from "./FilePanel";
import { buildTree, treeOrder } from "./buildTree";
import { useFileKeys } from "./useFileKeys";
import { useViewSettings } from "./useViewSettings";

/** A read-only, editor-like view of changed files. */
export function DiffViewer(props: {
  files: ChangedFile[];
  review?: LineReview;
}) {
  const { files, review } = props;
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
        />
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
              patch={file.patch}
              mode={settings.mode}
              wrap={settings.wrap}
            />
          ) : (
            <p className="p-3 text-xs text-muted-foreground">
              No preview: the file is binary or too large.
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
