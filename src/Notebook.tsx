import { useState, useRef } from "react";
import { Dialog } from "./DeckTools";
import { decodePhoto, photoCanvas } from "./PhotoLab";
import { item, type Item } from "./model";

type Output = { title: string; src: string };
type Cell = {
  outputs?: { data?: Record<string, string | string[]> }[];
  id?: string;
};
function outputs(cells: Cell[]) {
  const result: Output[] = [];
  cells.forEach((cell, i) => {
    cell.outputs?.forEach(({ data }, j) => {
      if (!data) return;
      const mime = ["image/png", "image/jpeg", "image/svg+xml"].find(
        (key) => data[key],
      );
      if (!mime) return;
      const bytes = data[mime];
      const value = Array.isArray(bytes) ? bytes.join("") : bytes;
      const src =
        mime === "image/svg+xml"
          ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(value)
          : "data:" + mime + ";base64," + value.replace(/\s/g, "");
      result.push({
        title:
          "セル " +
          (i + 1) +
          " · 出力 " +
          (j + 1) +
          (cell.id ? " · " + cell.id : ""),
        src,
      });
    });
  });
  return result;
}
export function Notebook({
  target,
  width,
  save,
  close,
}: {
  target?: Item;
  width: number;
  save: (v: Item) => void;
  close: () => void;
}) {
  const [list, set] = useState<Output[]>([]);
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const [index, pick] = useState(0);
  const [name, title] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const choice = list[index];
  async function load(file: File) {
    wait(true);
    warn("");
    pick(0);
    set([]);
    try {
      const result = outputs(JSON.parse(await file.text()).cells);
      if (!result.length) warn("保存されたPNG・JPEG・SVGの出力がありません。");
      set(result);
      title(file.name);
    } catch {
      warn("ノートブックの形式を確認してください。");
    } finally {
      wait(false);
    }
  }
  async function insert() {
    wait(true);
    warn("");
    try {
      const canvas = photoCanvas(await decodePhoto(choice.src), 4096);
      if (!input.current) return;
      const scale = Math.min((width - 150) / canvas.width, 540 / canvas.height);
      const w = canvas.width * scale,
        h = canvas.height * scale;
      const base =
        target ?? item("image", (width - w) / 2, (720 - h) / 2, w, h);
      const value = canvas.toDataURL();
      if (!value.startsWith("data:image/png;")) throw Error();
      save({
        ...base,
        value,
        crop: "contain",
        imageZoom: 1,
        panX: 50,
        panY: 50,
        alt: name + " · " + choice.title,
      });
    } catch {
      warn("この画像は読み込めません。");
    } finally {
      wait(false);
    }
  }
  return (
    <Dialog title="Jupyterの出力図" close={close}>
      <p>保存済みの画像を端末内で読み込みます。コードは実行しません。</p>
      <input
        disabled={busy}
        ref={input}
        type="file"
        aria-label="Jupyterノートブック"
        accept=".ipynb"
        onChange={(ev) => {
          const file = ev.target.files?.[0];
          if (file) void load(file);
        }}
      />
      {error && <p role="alert">{error}</p>}
      {choice && (
        <>
          <select
            disabled={busy}
            aria-label="出力セル"
            value={index}
            onChange={(ev) => {
              pick(Number(ev.target.value));
              warn("");
            }}
          >
            {list.map(({ title }, i) => (
              <option value={i} key={i}>
                {title}
              </option>
            ))}
          </select>
          <img
            src={choice.src}
            alt={choice.title}
            style={{ objectFit: "contain", height: "38vh" }}
          />
          <button disabled={busy} className="primary" onClick={insert}>
            {target ? "選択した図を差し替え" : "図を挿入"}
          </button>
        </>
      )}
    </Dialog>
  );
}
