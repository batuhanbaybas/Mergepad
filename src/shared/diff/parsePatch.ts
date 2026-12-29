export interface DiffLine {
  kind: "added" | "removed" | "context";
  text: string;
  oldNumber?: number;
  newNumber?: number;
  /** Lines below the first hunk header, later headers included. */
  position: number;
}

export interface Hunk {
  header: string;
  lines: DiffLine[];
}

/** Reads a unified diff as sent by GitHub and GitLab. */
export function parsePatch(patch: string): Hunk[] {
  const hunks: Hunk[] = [];
  let oldNumber = 0;
  let newNumber = 0;
  let position = -1;

  for (const raw of patch.replace(/\n$/, "").split("\n")) {
    if (position >= 0 || raw.startsWith("@@")) position++;
    const header = /^@@ -(\d+)(?:,\d+)? \+(\d+)/.exec(raw);
    if (header) {
      oldNumber = Number(header[1]);
      newNumber = Number(header[2]);
      hunks.push({ header: raw, lines: [] });
      continue;
    }
    // "\ No newline at end of file" is not a line of the file.
    if (raw.startsWith("\\")) continue;
    if (hunks.length === 0) hunks.push({ header: "", lines: [] });
    const { lines } = hunks[hunks.length - 1];
    const text = raw.slice(1);
    if (raw.startsWith("+")) {
      lines.push({ kind: "added", text, position, newNumber: newNumber++ });
    } else if (raw.startsWith("-")) {
      lines.push({ kind: "removed", text, position, oldNumber: oldNumber++ });
    } else {
      lines.push({
        kind: "context",
        text,
        position,
        oldNumber: oldNumber++,
        newNumber: newNumber++,
      });
    }
  }
  return hunks;
}

export type Row = [left: DiffLine | undefined, right: DiffLine | undefined];

/** Side by side: a run of removals sits next to the additions replacing it. */
export function splitRows(lines: DiffLine[]): Row[] {
  const rows: Row[] = [];
  let removed: DiffLine[] = [];
  let added: DiffLine[] = [];

  const flush = () => {
    for (let i = 0; i < Math.max(removed.length, added.length); i++) {
      rows.push([removed[i], added[i]]);
    }
    removed = [];
    added = [];
  };

  for (const line of lines) {
    if (line.kind === "removed") removed.push(line);
    else if (line.kind === "added") added.push(line);
    else {
      flush();
      rows.push([line, line]);
    }
  }
  flush();
  return rows;
}
