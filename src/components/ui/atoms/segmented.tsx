import type { ReactNode } from "react";
import { Button } from "@/components/ui/atoms/button";

interface Props<T extends string> {
  label: string;
  value: T;
  options: { value: T; title: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
}

/** A small set of choices, all visible. */
export function Segmented<T extends string>(props: Props<T>) {
  const { label, value, options, onChange } = props;
  return (
    <div
      role="group"
      aria-label={label}
      className="flex gap-1 rounded-lg border p-1"
    >
      {options.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="sm"
          variant={value === option.value ? "secondary" : "ghost"}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.icon}
          {option.title}
        </Button>
      ))}
    </div>
  );
}
