import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/atoms/card";
import type { ChangedFile } from "./changedFile";

function lineClass(line: string) {
  if (line.startsWith("+")) return "bg-diff-added";
  if (line.startsWith("-")) return "bg-diff-removed";
  if (line.startsWith("@@")) return "text-muted-foreground";
  return "";
}

/** Diff lines are mounted only while the file is open. */
export function DiffFile({ file }: { file: ChangedFile }) {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronDown : ChevronRight;

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <button
        type="button"
        aria-expanded={open}
        className="flex items-center gap-2 px-3 py-2 text-left text-sm hover:bg-accent"
        onClick={() => setOpen(!open)}
      >
        <Chevron className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 font-mono text-xs break-all">
          {file.previousPath && `${file.previousPath} → `}
          {file.path}
        </span>
        <span className="text-xs text-muted-foreground">{file.status}</span>
        <span className="text-xs">
          +{file.additions} −{file.deletions}
        </span>
      </button>
      {open &&
        (file.patch ? (
          <pre className="overflow-x-auto border-t py-2 font-mono text-xs">
            <code className="block w-max min-w-full">
              {file.patch.split("\n").map((line, index) => (
                <span key={index} className={`block px-3 ${lineClass(line)}`}>
                  {line || " "}
                </span>
              ))}
            </code>
          </pre>
        ) : (
          <p className="border-t px-3 py-2 text-xs text-muted-foreground">
            No preview: the file is binary or too large.
          </p>
        ))}
    </Card>
  );
}
