import type { ReactNode } from "react";
import {
  ChevronDown,
  ChevronUp,
  Columns2,
  PanelLeft,
  Rows2,
  WrapText,
} from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import type { ChangedFile } from "./changedFile";
import type { ViewMode } from "./DiffTable";
import type { ViewSettings } from "./useViewSettings";

interface Props {
  file: ChangedFile;
  position: number;
  count: number;
  onStep: (step: 1 | -1) => void;
  settings: ViewSettings;
  /** Comment navigation. */
  children?: ReactNode;
}

const modes: { id: ViewMode; label: string; Icon: typeof Rows2 }[] = [
  { id: "unified", label: "Unified", Icon: Rows2 },
  { id: "split", label: "Split", Icon: Columns2 },
];

export function DiffToolbar(props: Props) {
  const { file, position, count, onStep, settings, children } = props;
  const { mode, wrap, showFiles, update } = settings;
  const icon = { type: "button", size: "icon-sm" } as const;
  const slash = file.path.lastIndexOf("/") + 1;

  return (
    <div className="flex flex-wrap items-center gap-1 border-b px-2 py-1.5">
      <Button {...icon} variant="ghost" aria-label="Toggle file list" aria-pressed={showFiles} title="Toggle file list" onClick={() => update({ showFiles: !showFiles })}>
        <PanelLeft />
      </Button>
      {/* The folder gives way first, so the file name stays readable. */}
      <span
        className="flex min-w-32 flex-1 font-mono text-xs"
        title={file.previousPath ? `${file.previousPath} → ${file.path}` : file.path}
      >
        <span className="truncate text-muted-foreground">{file.path.slice(0, slash)}</span>
        <span className="truncate font-semibold">{file.path.slice(slash)}</span>
      </span>
      {children}
      {/* Redundant beside the file list, so it yields room on narrow windows. */}
      <div className={`items-center gap-1 ${showFiles ? "hidden xl:flex" : "flex"}`}>
        <span className="text-xs text-muted-foreground tabular-nums">
          {position} / {count}
        </span>
        <Button {...icon} variant="ghost" aria-label="Previous file" title="Previous file (K)" disabled={position <= 1} onClick={() => onStep(-1)}>
          <ChevronUp />
        </Button>
        <Button {...icon} variant="ghost" aria-label="Next file" title="Next file (J)" disabled={position >= count} onClick={() => onStep(1)}>
          <ChevronDown />
        </Button>
      </div>
      <Button {...icon} variant={wrap ? "secondary" : "ghost"} aria-label="Wrap lines" aria-pressed={wrap} title="Wrap lines" disabled={mode === "split"} onClick={() => update({ wrap: !wrap })}>
        <WrapText />
      </Button>
      <div role="group" aria-label="Diff layout" className="flex gap-1">
        {modes.map(({ id, label, Icon }) => (
          <Button key={id} type="button" size="sm" aria-label={label} title={label} variant={mode === id ? "secondary" : "ghost"} aria-pressed={mode === id} onClick={() => update({ mode: id })}>
            <Icon />
            <span className="hidden xl:inline">{label}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
