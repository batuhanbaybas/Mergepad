import { ChevronDown, ChevronUp, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";

interface Props {
  total: number;
  /** -1 before the first jump. */
  current: number;
  onJump: (index: number) => void;
}

export function CommentNav({ total, current, onJump }: Props) {
  if (total === 0) return null;
  const icon = { type: "button", size: "icon-sm", variant: "ghost" } as const;

  return (
    <div className="flex items-center gap-0.5 rounded-md border px-1.5">
      <MessageSquare className="size-3.5 text-muted-foreground" />
      <span className="px-1 text-xs tabular-nums">
        {current < 0 ? (
          <>
            {total}
            {/* The icon says enough where the toolbar is narrow. */}
            <span className="hidden xl:inline">
              {total === 1 ? " comment" : " comments"}
            </span>
          </>
        ) : (
          `${current + 1} / ${total}`
        )}
      </span>
      <Button {...icon} aria-label="Previous comment" title="Previous comment (P)" onClick={() => onJump(current < 0 ? -1 : current - 1)}>
        <ChevronUp />
      </Button>
      <Button {...icon} aria-label="Next comment" title="Next comment (N)" onClick={() => onJump(current + 1)}>
        <ChevronDown />
      </Button>
    </div>
  );
}
