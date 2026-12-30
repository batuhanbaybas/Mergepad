import { toneOf } from "@/shared/format/tone";

/** A repository's initial in its own color. */
export function RepositoryMark({ name }: { name: string }) {
  const short = name.slice(name.lastIndexOf("/") + 1);
  return (
    <span
      aria-hidden
      className={`grid size-6 shrink-0 place-content-center rounded-md text-xs font-semibold uppercase ${toneOf(name)}`}
    >
      {short.charAt(0)}
    </span>
  );
}
