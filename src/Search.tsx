import { hasText } from "./diagram";
import { useState } from "react";
import {
  CaseSensitive,
  Search,
  Replace,
  ReplaceAll,
  X,
  StickyNote,
  Type,
  Sigma,
  ArrowUpRight,
} from "lucide-react";
import { type Item, type Deck } from "./model";
import { patchItem } from "./runs";
import "./search.css";

type Match = {
  page: number;
  id?: string;
  kind: string;
  text: string;
  index: number;
};
export function SearchDialog({
  deck,
  go,
  replace,
  close,
}: {
  deck: Deck;
  go: (page: number, id?: string) => void;
  replace: (d: Deck, page: number) => void;
  close: () => void;
}) {
  const [q, query] = useState(""),
    [replacement, set] = useState(""),
    [exact, toggle] = useState(false);
  const [notes, includeNotes] = useState(false),
    [math, includeMath] = useState(false);
  const [count, report] = useState(0);
  const results: Match[] = [];
  const regular = new RegExp(
    q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    exact ? "g" : "gi",
  );
  function find(page: number, text: string, e?: Item) {
    for (const m of text.matchAll(regular))
      results.push({
        page,
        id: e?.id,
        kind: e?.kind ?? "notes",
        text,
        index: m.index,
      });
  }
  if (q)
    deck.slides.forEach((s, page) => {
      for (const t of s.items)
        if (!t.hidden && (hasText(t) || (math && t.kind === "math")))
          find(page, t.value, t);
      if (notes) find(page, s.notes);
    });
  function apply(only?: Match) {
    const hits = only ? [only] : results;
    if (!hits.length) return;
    const grouped = new Map<string, Match[]>();
    for (const hit of hits) {
      const key = hit.page + ":" + hit.id;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(hit);
    }
    function update(text: string, hit: Match) {
      return (
        text.slice(0, hit.index) +
        replacement +
        text.slice(hit.index + q.length)
      );
    }
    const slides = deck.slides.map((s, i) => {
      const changes = (id?: string) => grouped.get(i + ":" + id) ?? [];
      const items = s.items.map((t) =>
        changes(t.id).reduceRight(
          (old, hit) => patchItem(old, { value: update(old.value, hit) }),
          t,
        ),
      );
      return { ...s, items, notes: changes().reduceRight(update, s.notes) };
    });
    replace({ ...deck, slides }, hits[0].page);
    report(hits.length);
  }
  return (
    <div className="overlay" onClick={close}>
      <section
        role="dialog"
        aria-label="検索と置換"
        className="searchDialog"
        onClick={(a) => a.stopPropagation()}
      >
        <div className="searchLine">
          <Search />
          <input
            autoFocus
            placeholder="検索"
            value={q}
            onChange={(a) => {
              query(a.target.value);
              report(0);
            }}
            onKeyDown={(a) => {
              if (!a.nativeEvent.isComposing && a.key === "Enter" && results[0])
                go(results[0].page, results[0].id);
            }}
          />
          <small>{results.length} 件</small>
          <button
            title="大文字と小文字を区別"
            className={exact ? "active" : ""}
            onClick={() => toggle(!exact)}
          >
            <CaseSensitive />
          </button>
          <button title="閉じる" onClick={close}>
            <X />
          </button>
        </div>
        <div className="searchLine">
          <Replace />
          <input
            placeholder="置換後の文字列"
            value={replacement}
            onChange={(a) => set(a.target.value)}
          />
          <button
            className="primary"
            disabled={!results.length}
            onClick={() => apply()}
          >
            <ReplaceAll />
            すべて置換
          </button>
        </div>
        <div className="scope">
          <label>
            <input
              type="checkbox"
              checked={notes}
              onChange={(a) => includeNotes(a.target.checked)}
            />
            ノート
          </label>
          <label>
            <input
              type="checkbox"
              checked={math}
              onChange={(a) => includeMath(a.target.checked)}
            />
            LaTeX
          </label>
          <b />
          {count > 0 && <small>{count} 件を置換しました</small>}
        </div>
        <div className="hits">
          {results.map((hit, j) => (
            <div key={j} className="searchHit">
              <button
                onClick={() => go(hit.page, hit.id)}
                title="スライドへ移動"
              >
                <small>{hit.page + 1}</small>
                {hit.kind === "notes" ? (
                  <StickyNote />
                ) : hit.kind === "math" ? (
                  <Sigma />
                ) : (
                  <Type />
                )}
                <span>
                  {hit.text.slice(Math.max(0, hit.index - 25), hit.index)}
                  <mark>{hit.text.slice(hit.index, hit.index + q.length)}</mark>
                  {hit.text.slice(
                    hit.index + q.length,
                    hit.index + q.length + 50,
                  )}
                </span>
                <ArrowUpRight />
              </button>
              <button onClick={() => apply(hit)} title="この箇所を置換">
                <Replace />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
