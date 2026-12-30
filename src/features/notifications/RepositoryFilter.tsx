import { Button } from "@/components/ui/atoms/button";
import type { Group } from "./groupByRepository";
import { RepositoryMark } from "./RepositoryMark";

interface Props {
  groups: Group[];
  /** The shown repository's URL, or `null` for all of them. */
  current: string | null;
  onChange: (url: string | null) => void;
}

export function RepositoryFilter({ groups, current, onChange }: Props) {
  const total = groups.reduce((sum, group) => sum + group.unread, 0);
  const count = (unread: number) =>
    unread > 0 && (
      <span className="rounded-full bg-blue-600 px-1.5 text-xs text-white">
        {unread}
      </span>
    );

  return (
    <nav aria-label="Filter by repository" className="flex flex-wrap gap-2">
      <Button
        type="button"
        size="sm"
        variant={current === null ? "secondary" : "ghost"}
        aria-pressed={current === null}
        onClick={() => onChange(null)}
      >
        All repositories {count(total)}
      </Button>
      {groups.map(({ repository, unread }) => (
        <Button
          key={repository.url}
          type="button"
          size="sm"
          variant={current === repository.url ? "secondary" : "ghost"}
          aria-pressed={current === repository.url}
          title={repository.fullName}
          onClick={() => onChange(repository.url)}
        >
          <RepositoryMark name={repository.fullName} />
          {repository.fullName} {count(unread)}
        </Button>
      ))}
    </nav>
  );
}
