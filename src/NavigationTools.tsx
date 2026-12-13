import { useEffect, useRef, useState } from "react";
import { Dialog, type DeckToolProps } from "./DeckTools";
import {
  item,
  slide,
  slideHeading,
  uid,
  blue,
  type Item,
  type Slide,
} from "./model";
import { mainSlide } from "./Talks";
import { actions, jumpPrefix, type Jump } from "./navigation";
import { placeInSpace } from "./geometry";
import { raster } from "./raster";

export function ActionButton({
  insert,
  close,
}: {
  insert: (t: Item) => void;
  close: () => void;
}) {
  const [action, choose] = useState<Jump>("nextslide");
  const [label, rename] = useState("");
  const [color, paint] = useState(blue);
  const text = label.trim() || actions[action];
  function add() {
    const width = Math.max(150, Array.from(text).length * 24 + 40);
    insert({
      ...item("rect", 80, 600, width, 54, text, 22, color, true),
      align: "center",
      inlineTex: false,
      radius: 10,
      link: jumpPrefix + action,
    });
  }
  return (
    <Dialog title="操作ボタン" close={close}>
      <label>
        クリック時の動作
        <select value={action} onChange={(e) => choose(e.target.value as Jump)}>
          {Object.entries(actions).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <div className="row">
        <label>
          ラベル
          <input
            maxLength={22}
            placeholder={actions[action]}
            value={label}
            onChange={(e) => rename(e.target.value)}
          />
        </label>
        <label>
          塗りつぶし
          <input
            type="color"
            value={color}
            onChange={(e) => paint(e.target.value)}
          />
        </label>
      </div>
      <p>
        発表順に合わせて移動します。挿入後も「リンク」から動作を変更できます。
      </p>
      <div className="dialogActions">
        <b />
        <button className="primary" onClick={add}>
          挿入
        </button>
      </div>
    </Dialog>
  );
}

export function ThumbnailIndex({ deck, n, close, save }: DeckToolProps) {
  const [returnButtons, toggle] = useState(false);
  const [ids, pick] = useState<string[]>([]);
  const [title, rename] = useState("目次");
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const available = (s: Slide) =>
    s.appendix ? !s.skip : mainSlide(s, deck.minutes);
  const targets = deck.slides.flatMap((s, i) =>
    available(s) && ids.includes(s.id) ? [i] : [],
  );
  async function generate() {
    wait(true);
    fail("");
    try {
      await document.fonts.ready;
      const papers = document.querySelectorAll<HTMLElement>(".print > .paper");
      const W = deck.width;
      const cards: Item[] = [
        {
          ...item(
            "text",
            56,
            30,
            W - 112,
            64,
            title.trim(),
            40,
            undefined,
            true,
          ),
          inlineTex: false,
        },
      ];
      const columns = Math.min(targets.length, targets.length <= 4 ? 2 : 3);
      const rows = Math.ceil(targets.length / columns);
      const cellW = (W - 80) / columns,
        cellH = 552 / rows;
      const w = Math.min(cellW - 28, ((cellH - 52) * W) / 720),
        h = (w * 720) / W;
      for (const [j, index] of targets.entries()) {
        if (!active.current) return;
        const page = deck.slides[index];
        const img = await raster(papers[index], Math.min(1, (2 * w) / W));
        const rowStart = j - (j % columns);
        const rowCount = Math.min(columns, targets.length - rowStart);
        const x =
          (W - rowCount * cellW) / 2 + (j % columns) * cellW + (cellW - w) / 2;
        const y = 100 + Math.floor(j / columns) * cellH + (cellH - h - 36) / 2;
        const group = uid(),
          link = "#" + page.id;
        const heading = slideHeading(page);
        const caption = Array.from(heading)
          .slice(0, Math.floor(w / 18))
          .join("");
        cards.push(
          {
            ...item("image", x, y, w, h, img.toDataURL()),
            group,
            link,
            shadow: true,
            alt: heading,
          },
          {
            ...item("text", x, y + h + 7, w, 28, caption, 18, blue, true),
            align: "center",
            group,
            link,
            inlineTex: false,
          },
        );
      }
      if (!active.current) return;
      const pages = deck.slides.slice();
      const indexPage = slide(cards);
      if (returnButtons) {
        for (const i of targets) {
          const page = pages[i];
          const back: Item = {
            ...item(
              "rect",
              W - 158,
              615,
              128,
              40,
              "目次に戻る",
              18,
              blue,
              true,
            ),
            radius: 8,
            align: "center",
            link: "#" + indexPage.id,
          };
          const items = [...page.items, ...placeInSpace([back], page.items, W)];
          pages[i] = { ...page, items };
        }
      }
      pages.splice(n + 1, 0, indexPage);
      if (
        new Blob([JSON.stringify(pages), JSON.stringify(deck.masters ?? [])])
          .size > 265000000
      ) {
        fail(
          "資料が保存できる容量を超えます。選択する枚数を減らしてください。",
        );
        wait(false);
        return;
      }
      save({ ...deck, slides: pages }, n + 1);
    } catch {
      fail("縮小画像を作れませんでした。画像の読み込みを確認してください。");
      wait(false);
    }
  }
  return (
    <Dialog
      title="サムネイル目次"
      close={() => {
        active.current = false;
        close();
      }}
    >
      <label>
        見出し
        <input
          value={title}
          maxLength={20}
          onChange={(e) => rename(e.target.value)}
          disabled={busy}
        />
      </label>
      <div className="row">
        <button
          disabled={busy}
          onClick={() =>
            pick(
              deck.slides
                .filter((s) => available(s) && s.section)
                .slice(0, 9)
                .map((s) => s.id),
            )
          }
        >
          セクション先頭を選択
        </button>
        <button disabled={busy} onClick={() => pick([])}>
          選択解除
        </button>
        <b />
        {targets.length} / 9 枚
      </div>
      <div className="deckList">
        {deck.slides.map((s, i) => (
          <label key={s.id}>
            <input
              type="checkbox"
              checked={ids.includes(s.id)}
              disabled={
                busy ||
                !available(s) ||
                (ids.length >= 9 && !ids.includes(s.id))
              }
              onChange={(e) =>
                pick(
                  e.target.checked
                    ? [...ids, s.id]
                    : ids.filter((id) => id !== s.id),
                )
              }
            />
            <span>
              {i + 1}. {slideHeading(s)}
              {s.skip
                ? "（非表示）"
                : !available(s)
                  ? "（発表プラン対象外）"
                  : ""}
            </span>
          </label>
        ))}
      </div>
      <label>
        <input
          type="checkbox"
          checked={returnButtons}
          disabled={busy}
          onChange={(ev) => toggle(ev.target.checked)}
        />
        選んだ各ページに「目次に戻る」ボタンを追加
      </label>
      <p>
        選んだページの現在の画像を目次に使います。発表中は画像をクリックして移動し、Alt
        + ← で元のページに戻れます。
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="dialogActions">
        <b />
        <button
          className="primary"
          disabled={busy || !targets.length || !title.trim()}
          onClick={generate}
        >
          {busy ? "作成中…" : "現在のページの後に挿入"}
        </button>
      </div>
    </Dialog>
  );
}
