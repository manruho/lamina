import { plugins } from "@citation-js/core";
import "@citation-js/plugin-bibtex";
import { normalizeDoi } from "./bibliography";
import type { Reference } from "./model";

export function parseBibliography(source: string): Reference[] {
  const entries: ReturnType<typeof plugins.input.chain> = source
    .trimStart()
    .startsWith("[")
    ? JSON.parse(source)
    : plugins.input.chain(source, { forceType: "@bibtex/text" });
  const refs = entries.map((entry) => ({
    title: entry.title?.trim() ?? "",
    authors: (entry.author ?? [])
      .map(
        (name) =>
          name.literal ??
          [name.given, name["non-dropping-particle"], name.family]
            .filter(Boolean)
            .join(" "),
      )
      .join(", "),
    year: String(entry.issued?.["date-parts"]?.[0]?.[0] ?? ""),
    journal: entry["container-title"] ?? "",
    doi: normalizeDoi(entry.DOI ?? ""),
  }));
  if (
    !refs.every((ref) =>
      Object.values(ref).every((value) => typeof value === "string"),
    )
  )
    throw Error("invalid");
  return refs;
}
