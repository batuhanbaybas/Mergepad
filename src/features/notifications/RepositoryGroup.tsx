import { CheckCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import type { Group } from "./groupByRepository";
import { RepositoryMark } from "./RepositoryMark";

interface Props {
  group: Group;
  onMarkRead: () => void;
  /** The group's rows. */
  children: ReactNode;
}

export function RepositoryGroup({ group, onMarkRead, children }: Props) {
  const { repository, unread } = group;
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <header className="flex min-h-12 items-center gap-2 border-b bg-muted/40 px-4 py-2">
        <RepositoryMark name={repository.fullName} />
        <h2 className="min-w-0 text-sm font-semibold break-all">
          {repository.fullName}
        </h2>
        <span className="mr-auto text-xs whitespace-nowrap text-muted-foreground">
          {repository.provider === "github" ? "GitHub" : "GitLab"}
          {unread > 0 && ` · ${unread} unread`}
        </span>
        {unread > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Mark ${repository.fullName} read`}
            onClick={onMarkRead}
          >
            <CheckCheck />
            Mark read
          </Button>
        )}
      </header>
      <ul className="divide-y">{children}</ul>
    </Card>
  );
}
