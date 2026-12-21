import { useState } from "react";
import { Dialog, type DeckToolProps } from "./DeckTools";
import {
  type Slide,
  type Item,
  item,
  headingItem,
  layout,
  slideHeading,
  slide,
} from "./model";
import { hasText } from "./diagram";
import { locked } from "./geometry";
import { patchItem } from "./runs";
import { palettes, themeNames, themed } from "./themes";
import { Render } from "./Visual";
import { compose } from "./masters";
import "./officeTools.css";

function Preview({ page, width }: { page: Slide; width: number }) {
  return (
    <div
      className="officePreview"
      style={{ aspectRatio: width + "/720", background: page.bg }}
    >
      <div
        className="paper"
        style={{ width, transform: "scale(calc(100cqw / " + width + "px))" }}
      >
        <Render s={page} />
      </div>
    </div>
  );
}

function revealPage(node: HTMLButtonElement | null) {
  node?.scrollIntoView({ block: "nearest" });
}

export function Outline({ deck, n, save, close }: DeckToolProps) {
  const [pages, set] = useState(deck.slides),
    [at, go] = useState(n),
    [query, search] = useState("");
  const current = pages[at];
  const update = (changes: Partial<Slide>) =>
    set(pages.map((p, i) => (i === at ? { ...p, ...changes } : p)));
  const original = deck.slides.find((p) => p.id === current.id);
  const title = original ? headingItem(original) : current.items[0];
  function move(offset: number) {
    const copy = pages.slice();
    copy.splice(at, 1);
    copy.splice(at + offset, 0, current);
    set(copy);
    go(at + offset);
    search("");
  }
  function insertPage() {
    const copy = pages.slice();
    const next = themed(
      slide(layout(2, deck.width)),
      palettes[deck.palette ?? 0],
    );
    copy.splice(at + 1, 0, { ...next, masterId: deck.defaultMaster });
    set(copy);
    go(at + 1);
    search("");
  }
  const fields = current.items
    .filter(hasText)
    .sort(
      (a, b) =>
        Number(b.id === title?.id) - Number(a.id === title?.id) ||
        a.y - b.y ||
        a.x - b.x,
    );
  return (
    <Dialog title="アウトライン" close={close}>
      <input
        type="search"
        placeholder="本文・セクション・ノートを検索"
        value={query}
        onChange={(ev) => search(ev.target.value)}
      />
      <div className="row">
        <button onClick={insertPage}>次にページを追加</button>
        <button disabled={!at} onClick={() => move(-1)}>
          ページを上へ
        </button>
        <button disabled={at === pages.length - 1} onClick={() => move(1)}>
          ページを下へ
        </button>
      </div>
      <div className="outlineGrid">
        <div className="outlinePages">
          {pages.map(
            (p, i) =>
              [
                p.section,
                p.notes,
                slideHeading(p),
                ...p.items.filter(hasText).map((t) => t.value),
              ]
                .join("\n")
                .toLowerCase()
                .includes(query.trim().toLowerCase()) && (
                <button
                  key={p.id}
                  aria-pressed={i === at}
                  ref={i === at ? revealPage : undefined}
                  onClick={() => go(i)}
                >
                  {i + 1}. {slideHeading(p)}
                  {p.skip ? "（非表示）" : ""}
                </button>
              ),
          )}
          <p>該当するページがありません</p>
        </div>
        <div className="outlineFields" key={current.id}>
          <Preview
            page={compose({ ...deck, slides: pages }, at)}
            width={deck.width}
          />
          <label>
            セクション名
            <input
              value={current.section ?? ""}
              onChange={(ev) =>
                update({ section: ev.target.value || undefined })
              }
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={!!current.skip}
              onChange={(ev) => update({ skip: ev.target.checked })}
            />
            発表時に非表示
          </label>
          {fields.map((t) => (
            <label key={t.id}>
              {t.id === title?.id
                ? "タイトル"
                : t.kind === "text"
                  ? "本文"
                  : "図形"}
              {t.hidden ? "（非表示）" : ""}
              <textarea
                rows={Math.min(8, t.value.split("\n").length + 1)}
                disabled={locked(t) || !!t.cellLink || !!t.xref || !!t.citation}
                value={t.value}
                onChange={(ev) =>
                  update({
                    items: current.items.map((v) =>
                      v === t ? patchItem(v, { value: ev.target.value }) : v,
                    ),
                  })
                }
              />
            </label>
          ))}
          <label>
            発表者ノート
            <textarea
              rows={4}
              value={current.notes}
              onChange={(ev) => update({ notes: ev.target.value })}
            />
          </label>
        </div>
      </div>
      <div className="dialogActions">
        {at + 1} / {pages.length}
        <b />
        <button onClick={close}>キャンセル</button>
        <button
          className="primary"
          onClick={() => save({ ...deck, slides: pages }, at)}
        >
          適用
        </button>
      </div>
    </Dialog>
  );
}

const layouts = [
  "ステップ",
  "ピラミッド",
  "階段",
  "カード一覧",
  "タイムライン",
  "縦リスト",
] as const;
type Layout = (typeof layouts)[number];
function graphic(
  labels: string[],
  layout: Layout,
  width: number,
  palette: number,
  animate: boolean,
) {
  const colors = palettes[palette],
    count = labels.length,
    space = width * 0.88,
    left = width * 0.06,
    step = space / count;
  const nodes: Item[] = [];
  function box(
    i: number,
    x: number,
    y: number,
    w: number,
    h: number,
    extra: Partial<Item> = {},
  ) {
    const length = Array.from(labels[i]).reduce(
      (a, c) => a + (/^[ -~]$/.test(c) ? 0.62 : 1),
      0,
    );
    const size = Math.min(
      36,
      h * 0.52,
      ((w - 16) * (extra.preset ? 0.48 : 0.9)) / Math.max(1, length),
    );
    nodes.push({
      ...item("rect", x, y, w, h, labels[i], size, colors[i % 2], true),
      align: "center",
      valign: "middle",
      radius: 10,
      ...extra,
      ...(animate
        ? { animation: "fade" as const, trigger: "click" as const }
        : {}),
    });
  }
  if (layout === "タイムライン")
    nodes.push(item("rect", left, 358, space, 4, "", 20, colors[1]));
  labels.forEach((_, i) => {
    const x = left + i * step,
      dy = 480 / count;
    switch (layout) {
      case "ステップ":
        box(i, x, 290, step - 5, 140, { preset: "chevron" });
        break;
      case "ピラミッド": {
        const w = space * (0.34 + (0.66 * (i + 1)) / count);
        box(i, (width - w) / 2, 120 + dy * i, w, dy - 6, { radius: 3 });
        break;
      }
      case "階段":
        box(i, x, 520 - (340 * i) / (count - 1), step - 6, 110);
        break;
      case "カード一覧": {
        const cols = Math.ceil(count / 2),
          w = space / cols;
        box(
          i,
          left + (i % cols) * w,
          150 + Math.floor(i / cols) * 220,
          w - 12,
          204,
        );
        break;
      }
      case "タイムライン":
        nodes.push(
          item("ellipse", x + step / 2 - 12, 348, 24, 24, "", 20, colors[0]),
        );
        box(i, x, i % 2 ? 392 : 218, step - 6, 110);
        break;
      case "縦リスト":
        box(i, left, 120 + i * dy, space, dy - 8);
        break;
    }
  });
  return nodes;
}
export function Graphics({
  width,
  bg,
  source,
  palette,
  insert,
  close,
}: {
  width: number;
  bg: string;
  source: string;
  palette: number;
  insert: (items: Item[]) => void;
  close: () => void;
}) {
  const [raw, edit] = useState(
      source.includes("\n")
        ? source
        : "課題の整理\n仮説の設定\n実験と検証\n結果の共有",
    ),
    [layout, choose] = useState<Layout>("ステップ"),
    [theme, paint] = useState(palette),
    [animate, toggle] = useState(false);
  const labels = raw
    .split("\n")
    .map((s) => s.trim().replace(/^([•・*-]|\d+[.)])\s*/, ""))
    .filter(Boolean);
  const valid = labels.length >= 2 && labels.length <= 8;
  const items = valid ? graphic(labels, layout, width, theme, animate) : [];
  const small = items.some((t) => t.size < 12);
  return (
    <Dialog title="図解の作成" close={close}>
      <div className="row">
        {layouts.map((l) => (
          <button
            key={l}
            className={layout === l ? "active" : ""}
            aria-pressed={layout === l}
            onClick={() => choose(l)}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="graphicGrid">
        <textarea
          aria-label="図解の項目"
          rows={8}
          value={raw}
          onChange={(ev) => edit(ev.target.value)}
        />
        <Preview page={{ ...slide(items), bg }} width={width} />
      </div>
      <p>
        {!valid
          ? "1 行に 1 項目ずつ、2〜8 項目を入力してください。"
          : small
            ? "文字が小さくなるため、項目名を短くするか別の配置を選んでください。"
            : "1 行につき 1 項目。挿入後は図形ごとに編集できます。"}
      </p>
      <div className="row">
        <label>
          配色
          <select
            value={theme}
            onChange={(ev) => paint(Number(ev.target.value))}
          >
            {themeNames.map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={animate}
            onChange={(ev) => toggle(ev.target.checked)}
          />
          クリックごとに表示
        </label>
      </div>
      <div className="dialogActions">
        <button onClick={() => edit(labels.reverse().join("\n"))}>逆順</button>
        <b />
        <button
          className="primary"
          disabled={!valid || small}
          onClick={() => insert(items)}
        >
          挿入
        </button>
      </div>
    </Dialog>
  );
}

export function ColorReplace({ deck, n, save, close }: DeckToolProps) {
  const [scope, range] = useState("全ページ"),
    [background, include] = useState(false),
    [source, select] = useState(""),
    [target, paint] = useState("#00857c");
  const counts = new Map<string, number>();
  function colors<T extends object>(
    original: T,
    keys: (keyof T)[],
    from?: string,
  ): T {
    const copy = { ...original };
    for (const key of keys) {
      const value = original[key];
      if (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value)) continue;
      const hex = value.toLowerCase();
      if (!from) counts.set(hex, (counts.get(hex) ?? 0) + 1);
      else if (hex === from) Object.assign(copy, { [key]: target });
    }
    return copy;
  }
  function recolor(page: Slide, from?: string) {
    return {
      ...(background ? colors(page, ["bg"], from) : page),
      items: page.items.map((t) => {
        const result = colors(
          t,
          ["color", "labelColor", "highlight", "borderColor", "tableHeader"],
          from,
        );
        if (t.runs)
          result.runs = t.runs.map((r) =>
            colors(r, ["color", "highlight"], from),
          );
        return result;
      }),
    };
  }
  const all = scope !== "現在のページ",
    masters = scope === "全ページとマスター";
  function transform(from?: string) {
    return {
      ...deck,
      slides: deck.slides.map((p, i) =>
        all || i === n ? recolor(p, from) : p,
      ),
      masters: masters
        ? deck.masters?.map((m) => recolor(m, from))
        : deck.masters,
      footer:
        all && deck.footer ? colors(deck.footer, ["color"], from) : deck.footer,
    };
  }
  transform();
  const options = [...counts.keys()].sort(
    (a, b) => counts.get(b)! - counts.get(a)!,
  );
  const from = counts.has(source) ? source : options[0];
  const result = from ? transform(from) : deck;
  return (
    <Dialog title="色の置換" close={close}>
      <div className="row">
        <label>
          対象
          <select value={scope} onChange={(ev) => range(ev.target.value)}>
            {["現在のページ", "全ページ", "全ページとマスター"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={background}
            onChange={(ev) => include(ev.target.checked)}
          />
          背景も含める
        </label>
      </div>
      <div className="officeSwatches">
        {options.map((hex) => (
          <button
            key={hex}
            title={hex}
            aria-label={hex}
            aria-pressed={from === hex}
            style={{ background: hex }}
            onClick={() => select(hex)}
          />
        ))}
      </div>
      <label>
        {from ?? "対象色なし"} → 置換後
        <input
          type="color"
          value={target}
          onChange={(ev) => paint(ev.target.value)}
        />
        {target}
      </label>
      <Preview page={compose(result, n)} width={deck.width} />
      <p>
        現在のページのプレビューです。ロック中の要素も対象です。画像内の色は変わりません。
      </p>
      <div className="dialogActions">
        {counts.get(from) ?? 0} 件<b />
        <button onClick={close}>キャンセル</button>
        <button
          className="primary"
          disabled={!from || from === target}
          onClick={() => save(result)}
        >
          置換する
        </button>
      </div>
    </Dialog>
  );
}
