import { useState } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/atoms/card";
import { Input } from "@/components/ui/atoms/input";
import { groupByOwner } from "./groupByOwner";
import { RepositoryRow } from "./RepositoryRow";
import { repositoryKey } from "./selectionStore";
import type { Repository } from "./types";

interface Props {
  repositories: Repository[];
  currentKey: string;
  onOpen: (repository: Repository) => void;
}

export function RepositoryList(props: Props) {
  const { repositories, currentKey, onOpen } = props;
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const visible = repositories.filter((repository) =>
    repository.fullName.toLowerCase().includes(term),
  );

  if (repositories.length === 0) {
    return (
      <Card className="items-center text-sm text-muted-foreground">
        No repositories found for this account.
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="sticky top-0 z-10 bg-background py-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search repositories"
            placeholder="Search by name or owner…"
            className="h-10 pl-9"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
        </div>
      </div>
      {visible.length === 0 && (
        <Card className="items-center text-sm text-muted-foreground">
          Nothing matches “{search}”.
        </Card>
      )}
      <div className="flex flex-col gap-4">
        {groupByOwner(visible).map(([owner, group]) => (
          <section key={owner} aria-label={owner}>
            <h3 className="mb-2 px-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {owner} · {group.length}
            </h3>
            <ul className="flex flex-col gap-2">
              {group.map((repository) => (
                <RepositoryRow
                  key={repositoryKey(repository)}
                  repository={repository}
                  current={repositoryKey(repository) === currentKey}
                  onOpen={() => onOpen(repository)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
