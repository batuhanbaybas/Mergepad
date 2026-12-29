import { cn } from "@/shared/lib/utils";

export const shortName = (fullName: string) =>
  fullName.slice(fullName.lastIndexOf("/") + 1);

export const ownerName = (fullName: string) =>
  fullName.slice(0, Math.max(fullName.lastIndexOf("/"), 0));

export function RepositoryAvatar(props: {
  fullName: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-base font-semibold uppercase",
        props.className,
      )}
    >
      {shortName(props.fullName).charAt(0)}
    </span>
  );
}
