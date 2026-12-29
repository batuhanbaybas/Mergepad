import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";

interface Props {
  page: number;
  hasNext: boolean;
  onPage: (page: number) => void;
}

/** Previous and next; providers do not say how many pages there are. */
export function Pager({ page, hasNext, onPage }: Props) {
  if (page === 1 && !hasNext) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-3 text-sm"
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={page === 1}
        onClick={() => onPage(page - 1)}
      >
        <ChevronLeft />
        Previous
      </Button>
      <span className="text-muted-foreground">Page {page}</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!hasNext}
        onClick={() => onPage(page + 1)}
      >
        Next
        <ChevronRight />
      </Button>
    </nav>
  );
}
