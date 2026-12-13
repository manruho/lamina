import { useState } from "react";
import { Printer } from "lucide-react";
import { Dialog } from "./DeckTools";
import { type Deck, headingItem, slideHeading } from "./model";
import { compose } from "./masters";
import { Render } from "./Visual";
import { download } from "./files";
import { raster } from "./raster";
import { zipSync } from "fflate";

export function Handouts({
  deck,
  close,
  fail,
}: {
  deck: Deck;
  close: () => void;
  fail: (e: unknown) => void;
}) {
  const [layout, choose] = useState("notes");
  const [hidden, include] = useState(false);
  const [from, first] = useState(1);
  const [to, last] = useState(deck.slides.length);
  const [progress, report] = useState("");
  const [resolution, scale] = useState(1);
  const pages = deck.slides.flatMap((s, i) =>
    i + 1 >= from && i + 1 <= to && (hidden || !s.skip) ? [i] : [],
  );
  const invalid =
    !pages.length ||
    from < 1 ||
    to > deck.slides.length ||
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
      const nodes = document.querySelectorAll<HTMLElement>(".print > .paper");
      for (const [i, index] of pages.entries()) {
        report(i + 1 + " / " + pages.length);
        const canvas = await raster(nodes[index], resolution);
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
              max={deck.slides.length}
              value={from}
              onChange={(ev) => first(Number(ev.target.value))}
            />
          </label>
          <label>
            終了
            <input
              type="number"
              min={1}
              max={deck.slides.length}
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
          {invalid ? "範囲を確認してください" : groups.length + " ページ"}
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
                      className="paper"
                      style={{
                        width: deck.width,
                        background: deck.slides[i].bg,
                        transform: "scale(" + width / deck.width + ")",
                      }}
                    >
                      <Render s={compose(deck, i)} />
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
