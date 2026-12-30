import { List, Users } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";

interface Props {
  grouped: boolean;
  onChange: (grouped: boolean) => void;
}

export function GroupToggle({ grouped, onChange }: Props) {
  return (
    <div role="group" aria-label="List layout" className="flex gap-1">
      <Button
        type="button"
        size="sm"
        variant={grouped ? "ghost" : "secondary"}
        aria-pressed={!grouped}
        onClick={() => onChange(false)}
      >
        <List />
        List
      </Button>
      <Button
        type="button"
        size="sm"
        variant={grouped ? "secondary" : "ghost"}
        aria-pressed={grouped}
        onClick={() => onChange(true)}
      >
        <Users />
        By author
      </Button>
    </div>
  );
}
