import { useState } from "react";
import {
  type Item,
  type Deck,
  type CellLink,
  item,
  slideHeading,
} from "./model";
import { Dialog } from "./DeckTools";
import { rowsOf } from "./Data";
import { patchItem } from "./runs";

function label(link: CellLink, rows?: string[][]) {
  const v = rows?.[link.row]?.[link.column]?.trim();
  return v && Number.isFinite(Number(v))
    ? link.before + v + link.after
    : undefined;
}

export function cellReader(deck: Deck) {
  const sources = new Map<string, Item>();
  for (const s of deck.slides)
    for (const t of s.items)
      if (t.kind === "table" || t.kind === "chart") sources.set(t.id, t);
  const values = new Map<string, string[][]>();
  return (link: CellLink) => {
    const t = sources.get(link.source);
    if (!t) return;
    if (!values.has(t.id)) values.set(t.id, rowsOf(t.value));
    return label(link, values.get(t.id));
  };
}

// Stored text remains readable in exports and if its source is removed.
export function refreshCells(deck: Deck, previous: Deck) {
  if (!deck.slides.some((s) => s.items.some((t) => t.cellLink))) return deck;
  const read = cellReader(deck);
  const old = new Map(
    previous.slides.flatMap((s) => s.items.map((t) => [t.id, t] as const)),
  );
  const slides = deck.slides.map((s) => {
    const items = s.items.map((t) => {
      if (!t.cellLink) return t;
      const last = old.get(t.id);
      if (last && last.cellLink === t.cellLink && last.value !== t.value)
        return { ...t, cellLink: undefined };
      const value = read(t.cellLink);
      return value !== undefined && value !== t.value
        ? patchItem(t, { value })
        : t;
    });
    return items.some((t, i) => t !== s.items[i]) ? { ...s, items } : s;
  });
  return { ...deck, slides };
}

export function CellDiff({ deck, source }: { deck: Deck; source: Item }) {
  const rows = rowsOf(source.value);
  const changes = deck.slides.flatMap((page, i) =>
    page.items.flatMap((t) => {
      if (t.cellLink?.source !== source.id) return [];
      const next = label(t.cellLink, rows);
      return next === t.value
        ? []
        : [
            i +
              1 +
              "枚目　" +
              t.value +
              " → " +
              (next ?? "参照不可（前の値を保持）"),
          ];
    }),
  );
  return changes.length ? (
    <div className="cellDiff" role="status">
      <strong>連携する本文 · {changes.length}か所</strong>
      {changes.map((v, i) => (
        <div key={i}>{v}</div>
      ))}
    </div>
  ) : null;
}

export function CellDialog({
  deck,
  selected,
  save,
  close,
  color,
}: {
  deck: Deck;
  selected?: Item;
  save: (t: Item) => void;
  close: () => void;
  color: string;
}) {
  const target =
    selected?.kind === "text" &&
    !selected.citation &&
    !selected.numbered &&
    !selected.xref &&
    !selected.language
      ? selected
      : undefined;
  const sources = deck.slides.flatMap((s, i) =>
    s.items
      .filter((t) => t.kind === "chart" || t.kind === "table")
      .map((t, j) => ({
        t,
        title:
          i +
          1 +
          "枚目 " +
          slideHeading(s).slice(0, 18) +
          " · " +
          (t.kind === "chart" ? "グラフ" : "表") +
          " " +
          (j + 1),
      })),
  );
  const [link, set] = useState<CellLink>(
    target?.cellLink ?? {
      source:
        sources.find((v) => v.t === selected)?.t.id ?? sources[0]?.t.id ?? "",
      row: 1,
      column: 1,
      before: target?.value ?? "",
      after: "",
    },
  );
  const src = sources.find((v) => v.t.id === link.source);
  const rows = src ? rowsOf(src.t.value) : [];
  const value = label(link, rows);
  return (
    <Dialog title="数値を本文に連携" close={close}>
      {sources.length ? (
        <>
          <label>
            参照元
            <select
              value={link.source}
              onChange={(ev) =>
                set({ ...link, source: ev.target.value, row: 1, column: 1 })
              }
            >
              {!src && <option value={link.source}>参照元がありません</option>}
              {sources.map(({ t, title }) => (
                <option key={t.id} value={t.id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <div className="labActions">
            {(["row", "column"] as const).map((field, i) => (
              <label key={field}>
                {i ? "列" : "行"}
                <input
                  type="number"
                  min={1}
                  max={
                    i ? Math.max(1, ...rows.map((r) => r.length)) : rows.length
                  }
                  key={link.source}
                  defaultValue={link[field] + 1}
                  onBlur={(ev) => (ev.target.value = String(link[field] + 1))}
                  onChange={(ev) =>
                    set({
                      ...link,
                      [field]: Math.max(
                        0,
                        Math.trunc(Number(ev.target.value)) - 1,
                      ),
                    })
                  }
                />
              </label>
            ))}
            <small>
              先頭行を含むセル位置に連携 · {rows[link.row]?.[0]} /{" "}
              {rows[0]?.[link.column]}
            </small>
          </div>
          <label>
            数値の前
            <input
              value={link.before}
              onChange={(ev) => set({ ...link, before: ev.target.value })}
            />
          </label>
          <label>
            数値の後
            <input
              value={link.after}
              onChange={(ev) => set({ ...link, after: ev.target.value })}
            />
          </label>
          <p className="labPreview">
            {value ?? "数値が入ったセルを選んでください"}
          </p>
          <small>
            元データの並べ替え後も同じ位置を参照します。本文を直接編集すると連携を解除します。
          </small>
        </>
      ) : (
        <p>先に表かグラフを挿入してください。</p>
      )}
      <div className="dialogActions">
        {target?.cellLink && (
          <button onClick={() => save({ ...target, cellLink: undefined })}>
            現在の値で固定
          </button>
        )}
        <button
          className="primary"
          disabled={value === undefined}
          onClick={() => {
            if (value === undefined) return;
            const base =
              target ??
              item("text", 100, 300, deck.width - 200, 110, "", 32, color);
            save(patchItem(base, { value, cellLink: link }));
          }}
        >
          {target ? "本文に適用" : "本文を挿入"}
        </button>
      </div>
    </Dialog>
  );
}
