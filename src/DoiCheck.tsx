import { useState, useEffect, useRef } from "react";
import type { Deck, Reference } from "./model";
import { normalizeDoi } from "./bibliography";
import { background } from "./masters";

function registered(deck: Deck) {
  const refs = new Map<string, { title: string; pages: Set<number> }>();
  function add(ref?: Reference, page?: number) {
    if (!ref?.doi) return;
    const doi = normalizeDoi(ref.doi).toLowerCase();
    if (!doi) return;
    if (!refs.has(doi)) refs.set(doi, { title: ref.title, pages: new Set() });
    if (page !== undefined) refs.get(doi)!.pages.add(page);
  }
  for (const ref of deck.references ?? []) add(ref);
  deck.slides.forEach((s, i) => {
    for (const t of [...s.items, ...background(deck, i)]) add(t.citation, i);
  });
  return refs;
}
const kinds: Record<string, string> = {
  retraction: "撤回",
  correction: "訂正",
  withdrawal: "取り下げ",
  "expression-of-concern": "懸念表明",
  erratum: "正誤表",
};
type Notice = { type: string; DOI?: string; label?: string };
type Result = { doi: string; notices?: Notice[] };

export function DoiCheck({
  deck,
  go,
}: {
  deck: Deck;
  go: (page: number) => void;
}) {
  const [refs] = useState(() => registered(deck));
  const [results, set] = useState<Result[]>([]);
  const [busy, check] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  if (!refs.size) return null;
  async function run() {
    const controller = new AbortController();
    request.current = controller;
    const signal = controller.signal;
    check(true);
    set([]);
    for (const doi of refs.keys()) {
      if (signal.aborted) break;
      let notices: Notice[] | undefined;
      let stop = false;
      try {
        const response = await fetch(
          "https://api.crossref.org/works/" + encodeURIComponent(doi),
          {
            referrerPolicy: "no-referrer",
            signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
          },
        );
        stop = response.status === 429 || response.status === 403;
        if (!response.ok) throw Error();
        const { message } = await response.json();
        // updated-by lists notices about the cited work. update-to points the other way.
        const list = message["updated-by"] ?? [];
        if (
          message.DOI?.toLowerCase() === doi &&
          Array.isArray(list) &&
          list.every(
            (v) =>
              typeof v?.type === "string" &&
              (!v.DOI || typeof v.DOI === "string") &&
              (!v.label || typeof v.label === "string"),
          )
        )
          notices = list;
      } catch {
        if (signal.aborted) break;
      }
      set((prev) => [...prev, { doi, notices }]);
      if (stop) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    check(false);
  }
  return (
    <div className="doiCheck">
      <div className="labActions">
        <button onClick={() => (busy ? request.current?.abort() : void run())}>
          {busy ? "確認を中止" : "訂正・撤回を確認"}
        </button>
        <small>登録・引用DOI {refs.size}件をCrossrefに送信</small>
      </div>
      {!!results.length && (
        <p>
          照会 {results.length}/{refs.size}件 · 更新あり{" "}
          {results.filter((v) => v.notices?.length).length}件 · 取得失敗{" "}
          {results.filter((v) => !v.notices).length}件（Crossref登録分のみ）
        </p>
      )}
      {results.map(({ doi, notices }) => {
        if (notices && !notices.length) return null;
        const ref = refs.get(doi)!;
        return (
          <div className="doiResult" key={doi}>
            <strong>{ref.title}</strong> · {doi}
            {!notices
              ? "　取得できませんでした"
              : notices.map((v, i) => (
                  <div key={i}>
                    <strong>{kinds[v.type] ?? v.label ?? v.type}</strong>{" "}
                    {v.DOI && (
                      <a
                        href={
                          "https://doi.org/" +
                          v.DOI.split("/").map(encodeURIComponent).join("/")
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        {v.DOI}
                      </a>
                    )}
                  </div>
                ))}
            {[...ref.pages].map((page) => (
              <button key={page} onClick={() => go(page)}>
                {page + 1}枚目へ
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}
