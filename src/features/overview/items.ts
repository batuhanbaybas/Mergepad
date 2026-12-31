import { repositoryKey, type Repository } from "@/features/repositories";
import type { Mention, Overview, Target } from "./types";

/** In the order they are shown: what holds others up comes first. */
export const kinds = [
  "reviewRequested",
  "changesRequested",
  "mention",
] as const;
export type Kind = (typeof kinds)[number];

/** One thing that waits for the user, wherever it is. */
export interface Item {
  key: string;
  kind: Kind;
  repository: Repository;
  number: number;
  title: string;
  who: string;
  /** RFC 3339. */
  at: string;
  mention?: Mention;
}

export function collectItems(
  summaries: { target: Target; data?: Overview }[],
  mentions: Mention[],
): Item[] {
  const requests = summaries.flatMap(({ target: { repository }, data }) =>
    (data?.waiting ?? []).map((w) => ({
      key: `${repositoryKey(repository)}:${w.number}`,
      kind: w.reason as Kind,
      repository,
      number: w.number,
      title: w.title,
      who: w.author,
      at: w.updatedAt,
    })),
  );
  const named = mentions.map((mention) => ({
    key: mention.id,
    kind: "mention" as const,
    repository: mention.repository,
    number: mention.number,
    title: mention.title,
    who: mention.actor,
    at: new Date(mention.at * 1000).toISOString(),
    mention,
  }));
  return [...requests, ...named].sort(
    (a, b) =>
      kinds.indexOf(a.kind) - kinds.indexOf(b.kind) ||
      Date.parse(b.at) - Date.parse(a.at),
  );
}

export const openCount = ({ open, more }: Overview) =>
  more ? `${open}+` : `${open}`;

export const reference = ({ provider }: Repository, number: number) =>
  `${provider === "github" ? "#" : "!"}${number}`;
