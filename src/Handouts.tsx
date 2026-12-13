import { useState } from "react";
import { Printer } from "lucide-react";
import { Dialog } from "./DeckTools";
import { type Deck, headingItem, slideHeading } from "./model";
import { citationOrder, renumber } from "./numbering";
import { bibliography } from "./bibliography";
import { palettes } from "./Gallery";
import { compose } from "./masters";
import { Render } from "./Visual";
import { download } from "./files";
import { raster } from "./raster";
import { zipSync } from "fflate";

export function Handouts({
  deck: source,
  pageCount,
  close,
  fail,
}: {
  deck: Deck;
  pageCount: number;
  close: () => void;
  fail: (e: unknown) => void;
}) {
  const [layout, choose] = useState("notes");
  const [hidden, include] = useState(false);
  const [from, first] = useState(1);
  const [to, last] = useState(pageCount);
  const [progress, report] = useState("");
  const [resolution, scale] = useState(1);
  const pages = source.slides.flatMap((s, i) =>
    i + 1 >= from && i + 1 <= to && (hidden || !s.skip) ? [i] : [],
  );
  // Recompute citation numbers for the selection, keeping the original equation and figure labels.
  const selected = renumber(
    {
      ...source,
      slides: pages.map((i) => source.slides[i]),
    },
    source,
  );
  const deck = { ...selected, slides: source.slides.slice() };
  pages.forEach((index, i) => {
    deck.slides[index] = selected.slides[i];
  });
  let error = "";
  if (to > source.slides.length) {
    try {
      // A bibliography-only range selects from the full list allowed by the visibility setting.
      const referencesOnly = from > source.slides.length;
      const cited = referencesOnly
        ? { ...source, slides: source.slides.filter((s) => hidden || !s.skip) }
        : selected;
      const refs = bibliography(
        citationOrder(cited),
        source.width,
        palettes[source.palette ?? 0],
        true,
      );
      for (const ref of refs) {
        if (deck.slides.length >= to) break;
        if (deck.slides.length + 1 >= from) pages.push(deck.slides.length);
        deck.slides.push(ref);
      }
    } catch (err) {
      error = String(err);
    }
  }
  const invalid =
    !!error ||
    !pages.length ||
    from < 1 ||
    to > pageCount ||
    ![from, to].every(Number.isInteger);
  const notes = layout === "notes";
  const count = Number(layout) || 1;
  const cols = count === 9 ? 3 : count >= 4 ? 2 : 1;
  const rows = count / cols;
  const width = Math.min(
    (708 - (cols - 1) * 24) / cols,
    ((965 / rows - 38) * deck.width) / 720,
  );
  const groups = Array.from(
    { length: Math.ceil(pages.length / count) },
    (_, i) => pages.slice(i * count, (i + 1) * count),
  );
  async function images(format: "png" | "jpeg") {
    const files: Record<string, Uint8Array> = {};
    try {
      const nodes = document.querySelectorAll<HTMLElement>(".handouts .paper");
      for (const [i, index] of pages.entries()) {
        report(i + 1 + " / " + pages.length);
        const canvas = await raster(nodes[i], resolution);
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/" + format, 0.94),
        );
        if (!blob) throw Error("画像を保存できませんでした");
        files[String(index + 1).padStart(3, "0") + "." + format] =
          new Uint8Array(await blob.arrayBuffer());
      }
      download(
        new Blob([new Uint8Array(zipSync(files, { level: 0 }))], {
          type: "application/zip",
        }),
        deck.title + "-" + format + ".zip",
      );
    } catch (e) {
      fail(e);
    } finally {
      report("");
    }
  }
  function outline() {
    const text = pages
      .map((i) => {
        const s = deck.slides[i];
        const heading = headingItem(s);
        return [
          String(i + 1) + ". " + (heading?.value.trim() || slideHeading(s)),
          ...s.items
            .filter(
              (t) =>
                !t.hidden &&
                ["text", "math", "rect", "ellipse", "chart", "table"].includes(
                  t.kind,
                ) &&
                t !== heading,
            )
            .map((t) => t.value),
          s.notes && "発表者ノート\n" + s.notes,
        ]
          .filter(Boolean)
          .join("\n");
      })
      .join("\n\n");
    download(
      new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" }),
      deck.title + ".txt",
    );
  }
  return (
    <>
      <Dialog title="配布資料と一括出力" close={close}>
        <div className="row">
          <label>
            開始
            <input
              type="number"
              min={1}
              max={pageCount}
              value={from}
              onChange={(ev) => first(Number(ev.target.value))}
            />
          </label>
          <label>
            終了
            <input
              type="number"
              min={1}
              max={pageCount}
              value={to}
              onChange={(ev) => last(Number(ev.target.value))}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={hidden}
              onChange={() => include(!hidden)}
            />
            非表示を含める
          </label>
        </div>
        <div className="row">
          <label>
            印刷形式
            <select value={layout} onChange={(ev) => choose(ev.target.value)}>
              <option value="notes">発表者ノート付き</option>
              {[1, 2, 3, 4, 6, 9].map((n) => (
                <option key={n} value={n}>
                  A4 に {n} 枚
                </option>
              ))}
            </select>
          </label>
          <b />
          {invalid
            ? error || "範囲を確認してください"
            : groups.length + " ページ"}
          <button
            className="primary"
            disabled={invalid || !!progress}
            onClick={() => window.print()}
          >
            <Printer />
            PDF / 印刷
          </button>
        </div>
        <h4>画像をまとめて保存</h4>
        <div className="row">
          <select
            aria-label="出力サイズ"
            value={resolution}
            onChange={(ev) => scale(Number(ev.target.value))}
          >
            {[1, 1.5, 2].map((r) => (
              <option key={r} value={r}>
                {deck.width * r} × {720 * r}
              </option>
            ))}
          </select>
          {(["png", "jpeg"] as const).map((f) => (
            <button
              disabled={invalid || !!progress}
              key={f}
              onClick={() => images(f)}
            >
              {f.toUpperCase()}（ZIP）
            </button>
          ))}
        </div>
        <div className="row">
          <button disabled={invalid || !!progress} onClick={outline}>
            本文とノート（TXT）
          </button>
          <b />
          {progress}
        </div>
      </Dialog>
      <style>{"@page{size:A4 portrait;margin:0}"}</style>
      <div className="handouts">
        {groups.map((group, j) => (
          <div className="handoutPage" key={j}>
            <div className="row">
              {deck.title}
              <b />
              {j + 1} / {groups.length}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(" + cols + ",1fr)",
                gap: 24,
              }}
            >
              {group.map((i) => (
                <div key={i}>
                  <div
                    style={{
                      width,
                      height: (720 * width) / deck.width,
                      outline: "1px solid #cdd5e5",
                      margin: "auto",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        transform: "scale(" + width / deck.width + ")",
                        transformOrigin: "top left",
                      }}
                    >
                      <div
                        className="paper"
                        style={{
                          width: deck.width,
                          background: deck.slides[i].bg,
                        }}
                      >
                        <Render s={compose(deck, i)} />
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: "center" }}>{i + 1}</div>
                  {notes && <p>{deck.slides[i].notes}</p>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
