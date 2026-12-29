import { useState } from "react";
import { Columns2, Rows2 } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import type { ChangedFile } from "./changedFile";
import { DiffTable, type ViewMode } from "./DiffTable";
import { FileList } from "./FileList";

const MODE_KEY = "mergepad.diffMode";
const modes = [
  { id: "unified", label: "Unified", Icon: Rows2 },
  { id: "split", label: "Split", Icon: Columns2 },
] as const;

/** A read-only, editor-like view of changed files. */
export function DiffViewer({ files }: { files: ChangedFile[] }) {
  const [selected, setSelected] = useState(0);
  const [mode, setMode] = useState<ViewMode>(() =>
    localStorage.getItem(MODE_KEY) === "split" ? "split" : "unified",
  );
  const file = files[selected] ?? files[0];
  if (!file) return null;
  const split = mode === "split";

  function choose(next: ViewMode) {
    localStorage.setItem(MODE_KEY, next);
    setMode(next);
  }

  return (
    <Card
      className={`grid gap-0 overflow-hidden py-0 ${split ? "" : "md:grid-cols-[14rem_minmax(0,1fr)]"}`}
    >
      <FileList
        files={files}
        selected={selected}
        onSelect={setSelected}
        stacked={split}
      />
      <div className="flex min-w-0 flex-col">
        <div className="flex items-center gap-2 border-b px-3 py-1.5">
          <span className="min-w-0 flex-1 font-mono text-xs break-all">
            {file.previousPath && `${file.previousPath} → `}
            {file.path}
          </span>
          <div role="group" aria-label="Diff layout" className="flex gap-1">
            {modes.map(({ id, label, Icon }) => (
              <Button
                key={id}
                type="button"
                size="sm"
                variant={mode === id ? "secondary" : "ghost"}
                aria-pressed={mode === id}
                onClick={() => choose(id)}
              >
                <Icon />
                {label}
              </Button>
            ))}
          </div>
        </div>
        <div className="max-h-[70vh] overflow-auto">
          {file.patch ? (
            <DiffTable
              key={file.path}
              path={file.path}
              patch={file.patch}
              mode={mode}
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
