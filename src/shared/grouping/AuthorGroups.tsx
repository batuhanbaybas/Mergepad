import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/atoms/badge";
import { Card } from "@/components/ui/atoms/card";
import { Avatar } from "@/shared/comments/Avatar";

interface Author {
  name: string;
  avatarUrl?: string | null;
}

interface Props<T> {
  items: T[];
  authorOf: (item: T) => Author;
  renderRow: (item: T) => ReactNode;
  /** What one item is called, e.g. "commit". */
  noun: string;
}

/** One collapsible card per author, in the order they first appear. */
export function AuthorGroups<T>(props: Props<T>) {
  const { items, authorOf, renderRow, noun } = props;
  const groups = new Map<string, { author: Author; items: T[] }>();
  for (const item of items) {
    const author = authorOf(item);
    const group = groups.get(author.name) ?? { author, items: [] };
    group.items.push(item);
    groups.set(author.name, group);
  }

  return (
    <>
      {[...groups.values()].map(({ author, items }) => (
        <Card key={author.name} className="overflow-hidden py-0">
          <details open className="group/author">
            <summary className="flex cursor-pointer list-none items-center gap-3 bg-muted/50 px-4 py-2.5 hover:bg-accent [&::-webkit-details-marker]:hidden">
              <Avatar name={author.name} url={author.avatarUrl ?? null} />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                {author.name}
              </span>
              <Badge variant="secondary">
                {items.length} {items.length === 1 ? noun : `${noun}s`}
              </Badge>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open/author:rotate-180" />
            </summary>
            <ul className="divide-y border-t">{items.map(renderRow)}</ul>
          </details>
        </Card>
      ))}
    </>
  );
}
