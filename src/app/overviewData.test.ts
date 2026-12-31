// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type { Entry } from "@/features/notifications";
import type { Repository } from "@/features/repositories";
import { overviewTargets, unreadMentions } from "./overviewData";

const repository = (name: string): Repository => ({
  provider: "github",
  host: "github.com",
  id: name,
  fullName: `acme/${name}`,
  url: `https://github.com/acme/${name}`,
  isPrivate: true,
  description: null,
});

const entry = (
  id: string,
  kind: Entry["activity"]["kind"],
  read: boolean,
): Entry => ({
  id,
  repository: repository("api"),
  read,
  activity: {
    kind,
    number: 1,
    title: "T",
    actor: "ada",
    at: 1,
    branch: null,
  },
});

describe("overview data", () => {
  it("lists a watched and recent repository once", () => {
    const found = overviewTargets(
      [{ repository: repository("web") }],
      [repository("web"), repository("api")],
    );
    expect(found.map((t) => [t.repository.fullName, t.watched])).toEqual([
      ["acme/api", false],
      ["acme/web", true],
    ]);
  });

  it("keeps only unread mentions", () => {
    const found = unreadMentions([
      entry("a", "mentioned", false),
      entry("b", "mentioned", true),
      entry("c", "approved", false),
    ]);
    expect(found.map((m) => m.id)).toEqual(["a"]);
  });
});
