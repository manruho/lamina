import { normalizeDoi } from "./bibliography";
import type { Reference } from "./model";

type Work = {
  title?: string[];
  author?: { name?: string; given?: string; family?: string }[];
  issued?: { "date-parts"?: number[][] };
  "container-title"?: string[];
  DOI?: string;
};

async function fetchRecord(url: string) {
  const response = await fetch(url, {
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error();
  return response.json();
}

async function dataCite(doi: string): Promise<Reference[]> {
  const { data } = await fetchRecord(
    "https://api.datacite.org/dois/" +
      doi.split("/").map(encodeURIComponent).join("/"),
  );
  const record = data.attributes;
  const authors = record.creators.map(
    (a: { givenName?: string; familyName?: string; name: string }) =>
      [a.givenName, a.familyName].filter(Boolean).join(" ") || a.name,
  );
  return [
    {
      title: record.titles[0].title,
      authors: authors.join(", "),
      year: String(record.publicationYear ?? ""),
      journal: record.publisher ?? "",
      doi: record.doi,
    },
  ];
}

export async function lookup(input: string): Promise<Reference[]> {
  const query = normalizeDoi(input);
  const arxiv = query.match(
    /^(?:(?:https?:\/\/)?(?:www\.)?arxiv\.org\/(?:abs|pdf)\/|arxiv:\s*)?(\d{4}\.\d{4,5}|[a-z.-]+\/\d{7})(?:v\d+)?(?:\.pdf)?\/?$/i,
  );
  if (arxiv) return dataCite("10.48550/arXiv." + arxiv[1]);
  if (/^10\.48550\/arxiv\./i.test(query)) return dataCite(query);
  const doi = /^10\.\d{4,9}\/\S+$/.test(query);
  const path = doi
    ? "/" + encodeURIComponent(query)
    : "?rows=5&query.title=" + encodeURIComponent(query);
  try {
    const { message } = await fetchRecord(
      "https://api.crossref.org/works" + path,
    );
    const works: Work[] = doi ? [message] : message.items;
    return works
      .map((work) => ({
        title: work.title?.[0] ?? "",
        authors: (work.author ?? [])
          .map((a) => a.name || [a.given, a.family].filter(Boolean).join(" "))
          .join(", "),
        year: String(work.issued?.["date-parts"]?.[0]?.[0] ?? ""),
        journal: work["container-title"]?.[0] ?? "",
        doi: work.DOI ?? "",
      }))
      .filter((ref) => ref.title);
  } catch (error) {
    if (doi) return dataCite(query);
    throw error;
  }
}
