import { FontOptions } from "./FontOptions";
import { useState, useRef, useEffect } from "react";
import { Dialog, type DeckToolProps } from "./DeckTools";
import { hasText } from "./diagram";
import { fonts } from "./formatting";
import { slide, item, layout, type Slide, type Item } from "./model";
import { themed, palettes } from "./themes";

export function ReplaceFonts({ deck, save, close }: DeckToolProps) {
  const targets = [...deck.slides, ...(deck.masters ?? [])]
    .flatMap((s) => s.items)
    .filter((t) => (hasText(t) && !!t.value) || t.kind === "table");
  const used = [...new Set(targets.map((t) => t.font))];
  const [source, from] = useState(used[0] ?? "");
  const [font, to] = useState("");
  const matches = new Set(targets.filter((t) => t.font === source));
  const replace = (s: Slide) => ({
    ...s,
    items: s.items.map((t) => (matches.has(t) ? { ...t, font } : t)),
  });
  return (
    <Dialog title="フォントの置換" close={close}>
      <label>
        置換前
        <select value={source} onChange={(ev) => from(ev.target.value)}>
          {used.map((k) => (
            <option value={k} key={k}>
              {fonts[k]}
            </option>
          ))}
        </select>
      </label>
      <label>
        置換後
        <select value={font} onChange={(ev) => to(ev.target.value)}>
          <option value="">フォントを選択</option>
          <FontOptions />
        </select>
      </label>
      <p style={{ fontFamily: font, fontSize: 26 }}>研究発表　Aa 123</p>
      <div className="dialogActions">
        マスターを含む {matches.size} 個の要素
        <b />
        <button
          className="primary"
          disabled={!matches.size || !font || source === font}
          onClick={() =>
            save({
              ...deck,
              slides: deck.slides.map(replace),
              masters: deck.masters?.map(replace),
            })
          }
        >
          すべて置換
        </button>
      </div>
    </Dialog>
  );
}

async function photoPage(
  file: File,
  width: number,
  captions: boolean,
  cover: boolean,
) {
  if (!/^image\/(png|jpe?g|gif|webp|svg\+xml)$/.test(file.type)) throw Error();
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const img = new Image();
  img.src = data;
  await img.decode();
  const title = file.name.replace(/\.[^.]+$/, "");
  const image: Item = {
    ...item("image", 0, 0, width, captions ? 620 : 720, data),
    crop: cover ? "cover" : "contain",
    alt: title,
  };
  const caption: Item = {
    ...item("text", 35, 642, width - 70, 58, title, 25),
    align: "center",
    inlineTex: false,
  };
  return slide(captions ? [image, caption] : [image]);
}

export function BulkSlides({ deck, n, save, close }: DeckToolProps) {
  const [outline, write] = useState("");
  const [photos, choose] = useState<File[]>([]);
  const [captions, toggle] = useState(true);
  const [cover, crop] = useState(false);
  const [album, setAlbum] = useState(false);
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  const parts = outline
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean);
  const cancelled = useRef(false);
  useEffect(
    () => () => {
      cancelled.current = true;
    },
    [],
  );
  const count = album ? photos.length : parts.length;
  function insert(pages: Slide[]) {
    const slides = deck.slides.slice();
    slides.splice(
      n + 1,
      0,
      ...pages.map((s) => ({ ...s, masterId: deck.defaultMaster })),
    );
    save({ ...deck, slides }, n + 1);
  }
  async function generate() {
    if (!album) {
      insert(
        parts.map((block) => {
          const [title, ...body] = block.split("\n");
          const [heading, text] = layout(2, deck.width);
          heading.value = title.replace(/^#+\s+/, "");
          text.value = body.join("\n").replace(/^[-*] /gm, "• ");
          return themed(
            slide(text.value ? [heading, text] : [heading]),
            palettes[deck.palette ?? 0],
          );
        }),
      );
      return;
    }
    const total = photos.reduce((bytes, v) => bytes + v.size, 0);
    if (total * 1.34 + new Blob([JSON.stringify(deck)]).size > 265000000)
      return report("保存容量を超えます。枚数を減らしてください。");
    wait(true);
    const pages: Slide[] = [];
    try {
      for (const file of photos) {
        pages.push(await photoPage(file, deck.width, captions, cover));
        if (cancelled.current) return;
      }
    } catch {
      report("読み込めない画像があります。ファイルを確認してください。");
      wait(false);
      return;
    }
    insert(pages);
  }
  return (
    <Dialog title="まとめてスライドを作成" close={close}>
      <div className="dialogTabs">
        <button
          aria-pressed={!album}
          className={!album ? "active" : ""}
          disabled={busy}
          onClick={() => {
            setAlbum(false);
            report("");
          }}
        >
          アウトライン
        </button>
        <button
          aria-pressed={album}
          className={album ? "active" : ""}
          disabled={busy}
          onClick={() => {
            setAlbum(true);
            report("");
          }}
        >
          フォトアルバム
        </button>
      </div>
      <div hidden={!album}>
        <input
          type="file"
          aria-label="写真を選択"
          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
          multiple
          disabled={busy}
          onChange={(ev) => {
            choose(Array.from(ev.target.files ?? []));
            report("");
          }}
        />
        <label>
          <input
            type="checkbox"
            disabled={busy}
            checked={captions}
            onChange={() => toggle(!captions)}
          />
          ファイル名をキャプションにする
        </label>
        <label>
          <input
            type="checkbox"
            disabled={busy}
            checked={cover}
            onChange={() => crop(!cover)}
          />
          枠いっぱいに切り抜く
        </label>
      </div>
      {!album && (
        <>
          <p>空行でページを区切り、各ページの先頭行をタイトルにします。</p>
          <textarea
            rows={9}
            aria-label="アウトラインから作成"
            value={outline}
            placeholder={"背景\n- 目的\n- 先行研究\n\n方法\n実験の手順"}
            onChange={(ev) => write(ev.target.value)}
          />
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="dialogActions">
        {n + 1}枚目の後に追加
        <b />
        <button
          disabled={busy || !count}
          className="primary"
          onClick={generate}
        >
          {busy ? "作成中…" : count + " 枚を挿入"}
        </button>
      </div>
    </Dialog>
  );
}
