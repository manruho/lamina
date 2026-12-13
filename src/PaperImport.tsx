import { useState, useEffect } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { Dialog } from "./DeckTools";
import {
  item,
  slide,
  uid,
  ink,
  blue,
  type Region,
  type Item,
  type Slide,
  type Reference,
} from "./model";
import { RegionPicker } from "./RegionPicker";

async function openPdf(file: File) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = worker;
  const base = new URL(
    import.meta.env.DEV ? "./node_modules/pdfjs-dist/" : "./pdf/",
    document.baseURI,
  ).href;
  const task = pdf.getDocument({
    data: await file.arrayBuffer(),
    cMapUrl: base + "cmaps/",
    cMapPacked: true,
    standardFontDataUrl: base + "standard_fonts/",
    wasmUrl: base + "wasm/",
    isEvalSupported: false,
  });
  try {
    return await task.promise;
  } catch (error) {
    await task.destroy();
    throw error;
  }
}
async function render(doc: PDFDocumentProxy, page: number) {
  const pdfPage = await doc.getPage(page);
  const box = pdfPage.getViewport({ scale: 1 });
  const viewport = pdfPage.getViewport({
    scale: 2400 / Math.max(box.width, box.height),
  });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await pdfPage.render({ canvas, viewport }).promise;
  return { canvas, snapshot: canvas.toDataURL("image/jpeg", 0.9) };
}

export function PaperImport({
  width,
  references,
  color,
  insert,
  create,
  close,
}: {
  width: number;
  references: Reference[];
  color: string;
  insert: (items: Item[]) => void;
  create: (pages: Slide[]) => void;
  close: () => void;
}) {
  const [file, choose] = useState<File>();
  const [doc, loaded] = useState<PDFDocumentProxy>();
  const [page, turn] = useState(1);
  const [preview, display] = useState<Awaited<ReturnType<typeof render>>>();
  const [region, select] = useState<Region>();
  const [figure, label] = useState("Fig. 1");
  const [index, pick] = useState(-1);
  const [queue, store] = useState<Slide[]>([]);
  const [error, warn] = useState("");
  const ref = references[index];
  useEffect(() => {
    if (!file) return;
    let active = true;
    const reading = openPdf(file);
    reading.then(
      (pdf) => {
        if (active) loaded(pdf);
      },
      () => {
        if (active)
          warn("PDFを開けません。パスワードのないPDFを選んでください。");
      },
    );
    return () => {
      active = false;
      void reading.then((pdf) => pdf.destroy()).catch(() => {});
    };
  }, [file]);
  useEffect(() => {
    if (!doc) return;
    let active = true;
    render(doc, page).then(
      (v) => {
        if (active) display(v);
      },
      () => {
        if (active) warn("ページを表示できません");
      },
    );
    return () => {
      active = false;
    };
  }, [doc, page]);
  function go(n: number) {
    if (!Number.isInteger(n) || n < 1 || n > (doc?.numPages ?? 1) || n === page)
      return;
    display(undefined);
    select(undefined);
    warn("");
    turn(n);
  }
  const source = [
    ref ? ref.authors.split(",")[0] || ref.title : file?.name,
    ref?.year,
    figure.trim(),
    "p. " + page,
    ref?.doi,
  ]
    .filter(Boolean)
    .join(" · ");
  function capture(onNewPage: boolean) {
    if (!preview || !region || !file) return;
    const crop = document.createElement("canvas");
    const { canvas, snapshot } = preview;
    crop.width = Math.max(1, Math.round(canvas.width * region.w));
    crop.height = Math.max(1, Math.round(canvas.height * region.h));
    crop
      .getContext("2d")!
      .drawImage(
        canvas,
        -Math.round(region.x * canvas.width),
        -Math.round(region.y * canvas.height),
      );
    const group = uid();
    const scale = Math.min((width - 144) / crop.width, 440 / crop.height);
    const w = crop.width * scale,
      h = crop.height * scale;
    const image: Item = {
      ...item("image", (width - w) / 2, 334 - h / 2, w, h, crop.toDataURL()),
      group,
      alt: source,
      paperSource: {
        name: file.name,
        figure: figure.trim(),
        region,
        page,
        snapshot,
      },
    };
    const caption: Item = {
      ...item(
        "text",
        72,
        574,
        width - 144,
        112,
        source,
        20,
        onNewPage ? ink : color,
      ),
      align: "center",
      group,
      citation: ref,
      inlineTex: false,
    };
    if (!onNewPage) {
      insert([image, caption]);
      return;
    }
    const title = item(
      "text",
      72,
      30,
      width - 144,
      72,
      figure.trim() || "図の読解",
      36,
      blue,
      true,
    );
    store([...queue, slide([title, image, caption])]);
    label("Fig. " + (queue.length + 2));
    select(undefined);
  }
  return (
    <Dialog title="論文PDFから図を挿入" close={close}>
      <div className="labGrid">
        <div className="labView">
          {preview ? (
            <RegionPicker
              src={preview.snapshot}
              region={region}
              select={select}
            />
          ) : (
            <p>
              {error ||
                (file
                  ? "PDFを読み込み中…"
                  : "PDFを選び、図の範囲をドラッグしてください。")}
            </p>
          )}
        </div>
        <div className="labControls">
          <label>
            論文PDF
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(ev) => {
                const next = ev.target.files?.[0];
                if (!next) return;
                if (file) pick(-1);
                choose(next);
                loaded(undefined);
                display(undefined);
                turn(1);
                select(undefined);
                warn("");
              }}
            />
          </label>
          {doc && (
            <div className="labActions">
              <button disabled={page === 1} onClick={() => go(page - 1)}>
                前へ
              </button>
              <input
                type="number"
                aria-label="PDFページ"
                min={1}
                max={doc.numPages}
                key={page}
                defaultValue={page}
                onBlur={(ev) => {
                  go(ev.target.valueAsNumber);
                  ev.target.value = String(page);
                }}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter") ev.currentTarget.blur();
                }}
              />{" "}
              / {doc.numPages}
              <button
                disabled={page === doc.numPages}
                onClick={() => go(page + 1)}
              >
                次へ
              </button>
            </div>
          )}
          <label>
            出典
            <select value={index} onChange={(ev) => pick(+ev.target.value)}>
              <option value={-1}>PDFファイル名</option>
              {references.map((t, i) => (
                <option key={i} value={i}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            図番号
            <input
              value={figure}
              maxLength={60}
              onChange={(ev) => label(ev.target.value)}
            />
          </label>
          {file && <p>{source}</p>}
          <p>
            元ページの画像を発表者ツール用に保存します。「配布用コピー」で除外できます。
          </p>
          <button disabled={!region} onClick={() => capture(true)}>
            切り抜きを新規スライドに追加
          </button>
          {queue.map((s, i) => (
            <div className="labActions" key={s.id}>
              {s.items[0].value} · p. {s.items[1].paperSource?.page}
              <button onClick={() => store(queue.filter((v) => v !== s))}>
                除く
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="dialogActions">
        <small>端末内で処理します</small>
        {queue.length ? (
          <button className="primary" onClick={() => create(queue)}>
            {queue.length}枚を現在のページの後に挿入
          </button>
        ) : (
          <button
            className="primary"
            disabled={!region}
            onClick={() => capture(false)}
          >
            現在のページに挿入
          </button>
        )}
      </div>
    </Dialog>
  );
}
