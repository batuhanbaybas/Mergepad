import type { ChangedFile } from "./changedFile";

const marks = {
  added: { letter: "A", color: "text-green-600 dark:text-green-400" },
  removed: { letter: "D", color: "text-destructive" },
  renamed: { letter: "R", color: "text-blue-600 dark:text-blue-400" },
  modified: { letter: "M", color: "text-amber-600 dark:text-amber-400" },
};

interface Props {
  files: ChangedFile[];
  selected: number;
  onSelect: (index: number) => void;
  /** Sits above the code instead of beside it. */
  stacked: boolean;
}

export function FileList({ files, selected, onSelect, stacked }: Props) {
  return (
    <ul
      className={`max-h-48 overflow-y-auto border-b py-1 ${stacked ? "" : "md:max-h-[70vh] md:border-r md:border-b-0"}`}
    >
      {files.map((file, index) => {
        const slash = file.path.lastIndexOf("/");
        const mark = marks[file.status];
        return (
          <li key={file.path}>
            <button
              type="button"
              title={file.path}
              aria-current={index === selected}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-mono text-xs hover:bg-accent aria-[current=true]:bg-accent"
              onClick={() => onSelect(index)}
            >
              <span className={`w-3 font-semibold ${mark.color}`} aria-label={file.status}>
                {mark.letter}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{file.path.slice(slash + 1)}</span>
                {slash > 0 && (
                  <span className="block truncate text-muted-foreground">
                    {file.path.slice(0, slash)}
                  </span>
                )}
              </span>
              <span className="text-muted-foreground">
                +{file.additions} −{file.deletions}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
