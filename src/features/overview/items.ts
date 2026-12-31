import { repositoryKey, type Repository } from "@/features/repositories";
import type { Mention, OpenRequest, Overview, Target } from "./types";

/** In the order they are shown: what holds others up comes first. */
export const kinds = [
  "reviewRequested",
  "changesRequested",
  "mention",
] as const;
export type Kind = (typeof kinds)[number];

/** One row of a list, wherever its request is. */
export interface Row {
  key: string;
  repository: Repository;
  number: number;
  title: string;
  /** Absent for a mention whose request was not read. */
  request?: OpenRequest;
  /** RFC 3339. */
  at: string;
  kind?: Kind;
  mention?: Mention;
  mine?: boolean;
}

/** One thing that waits for the user. */
export type Item = Row & { kind: Kind };

export interface Summary {
  target: Target;
  data?: Overview;
  /** When `data` was read, in milliseconds. */
  readAt?: number;
}

const keyOf = (repository: Repository, number: number) =>
  `${repositoryKey(repository)}:${number}`;

function row(repository: Repository, request: OpenRequest) {
  return {
    key: keyOf(repository, request.number),
    repository,
    number: request.number,
    title: request.title,
    request,
    at: request.updatedAt,
  };
}

/** Merged or closed since the mention: read later, and not among the open. */
function ended(mention: Mention, found: Summary | undefined): boolean {
  const data = found?.data;
  if (!data || data.more || (found.readAt ?? 0) < mention.at * 1000) {
    return false;
  }
  return ![...data.waiting, ...data.others].some(
    (r) => r.number === mention.number,
  );
}

export function collectItems(
  summaries: Summary[],
  mentions: Mention[],
): Item[] {
  const requests = summaries.flatMap(({ target: { repository }, data }) =>
    (data?.waiting ?? []).map((w) => ({
      ...row(repository, w),
      kind: w.reason as Kind,
    })),
  );
  const named = mentions.flatMap((mention) => {
    const key = repositoryKey(mention.repository);
    const found = summaries.find(
      (s) => repositoryKey(s.target.repository) === key,
    );
    if (ended(mention, found)) return [];
    return {
      key: mention.id,
      kind: "mention" as const,
      repository: mention.repository,
      number: mention.number,
      title: mention.title,
      request: [
        ...(found?.data?.waiting ?? []),
        ...(found?.data?.others ?? []),
      ].find((r) => r.number === mention.number),
      at: new Date(mention.at * 1000).toISOString(),
      mention,
    };
  });
  return [...requests, ...named].sort(
    (a, b) =>
      kinds.indexOf(a.kind) - kinds.indexOf(b.kind) ||
      Date.parse(b.at) - Date.parse(a.at),
  );
}

/** The open requests not already listed as waiting, latest first. */
export function collectOthers(summaries: Summary[], items: Item[]): Row[] {
  const listed = new Set(items.map((i) => keyOf(i.repository, i.number)));
  return summaries
    .flatMap(({ target: { repository }, data }) =>
      (data?.others ?? []).map((other) => ({
        ...row(repository, other),
        mine: other.mine,
      })),
    )
    .filter((r) => !listed.has(keyOf(r.repository, r.number)))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export const openCount = ({ open, more }: Overview) =>
  more ? `${open}+` : `${open}`;

export const reference = ({ provider }: Repository, number: number) =>
  `${provider === "github" ? "#" : "!"}${number}`;
