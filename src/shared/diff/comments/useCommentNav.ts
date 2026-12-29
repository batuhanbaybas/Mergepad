import { useCallback, useEffect, useState } from "react";
import { sameComment, type PlacedComment } from "./orderComments";
import type { LineComment } from "./types";

/** A new object on every jump, so that jumping again scrolls again. */
export interface Focus {
  comment: LineComment;
}

/** Steps through comments across files; N and P do the same. */
export function useCommentNav(
  items: PlacedComment[],
  openFile: (fileIndex: number) => void,
) {
  const [focus, setFocus] = useState<Focus | null>(null);
  const current = items.findIndex((item) =>
    sameComment(item.comment, focus?.comment),
  );

  const jump = useCallback(
    (index: number) => {
      // Past either end continues at the other one.
      const item = items[(index + items.length) % items.length];
      if (!item) return;
      if (item.fileIndex !== undefined) openFile(item.fileIndex);
      setFocus({ comment: item.comment });
    },
    [items, openFile],
  );

  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as Element).closest?.("input, textarea")) return;
      if (event.key === "n") jump(current + 1);
      if (event.key === "p") jump(current < 0 ? -1 : current - 1);
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [jump, current]);

  return { focus, current, jump };
}
