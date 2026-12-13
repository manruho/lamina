import { EditorDialog } from "./EditorDialog";
import { useEffect, useState } from "react";
import { Workflow } from "lucide-react";
import { item, type Item } from "./model";

const dot =
  'digraph G {\n  rankdir=LR\n  node [shape=box style="rounded,filled" fillcolor="#eef4ff" color="#2854aa" fontname="sans-serif"]\n  Input -> Encoder -> Decoder -> Output\n  Encoder -> Output [style=dashed]\n}';
const circuit =
  "\\begin{quantikz}\n\\gate{H} & \\ctrl{1} & \\qw & \\meter{} \\\\\n\\qw & \\targ{} & \\gate{X} & \\meter{}\n\\end{quantikz}";

// A compact, deterministic subset of the Quantikz matrix syntax.
function quantum(source: string) {
  const body = source
    .trim()
    .match(/^\\begin\{quantikz\}([\s\S]+)\\end\{quantikz\}$/);
  if (!body) throw Error("quantikz 環境を確認してください。");
  const rows = body[1]
    .trim()
    .replace(/\\\\$/, "")
    .split(/\\\\/)
    .map((row) => row.split("&").map((s) => s.trim()));
  const columns = Math.max(...rows.map((row) => row.length));
  if (columns > 64 || rows.length > 32)
    throw Error("32 行 × 64 列まで対応しています。");
  const width = columns * 100 + 40;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 " + width + " " + rows.length * 80);
  function draw(tag: string, attrs: Record<string, string | number>) {
    const el = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attrs))
      el.setAttribute(key, String(value));
    svg.appendChild(el);
    return el;
  }
  svg.setAttribute("stroke", "#193563");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("fill", "white");
  rows.forEach((_, i) =>
    draw("line", { x1: 10, x2: width - 10, y1: i * 80 + 40, y2: i * 80 + 40 }),
  );
  rows.forEach((row, i) =>
    row.forEach((v, j) => {
      const x = j * 100 + 70,
        y = i * 80 + 40;
      if (!v || v === "\\qw") return;
      const ctrl = v.match(/^\\ctrl\{(-?\d+)\}$/);
      const gate = v.match(/^\\gate\{([^{}\\]{1,5})\}$/);
      if (ctrl && +ctrl[1] && rows[i + Number(ctrl[1])]) {
        draw("line", { x1: x, y1: y, x2: x, y2: y + Number(ctrl[1]) * 80 });
        draw("circle", { cx: x, cy: y, r: 6, fill: "#193563" });
      } else if (v === "\\targ{}") {
        draw("circle", { cx: x, cy: y, r: 16 });
        draw("path", { d: "M" + x + " " + (y - 16) + "v32m-16 -16h32" });
      } else if (gate || v === "\\meter{}") {
        draw("rect", { x: x - 36, y: y - 24, width: 72, height: 48, rx: 5 });
        draw("text", {
          x,
          y: y + 7,
          "text-anchor": "middle",
          "font-size": 20,
          "font-family": "sans-serif",
          stroke: "none",
          fill: "#193563",
        }).textContent = gate?.[1] ?? "M";
      } else throw Error(i + 1 + " 行目の命令を確認してください。");
    }),
  );
  return svg;
}
async function generate(source: string) {
  const svg = source.trim().startsWith("\\begin{quantikz}")
    ? quantum(source)
    : (await (await import("@viz-js/viz")).instance()).renderSVGElement(source);
  const { width, height } = svg.viewBox.baseVal;
  if (!(width > 0 && height > 0)) throw Error("図が空です。");
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  const bytes = new TextEncoder().encode(
    new XMLSerializer().serializeToString(svg),
  );
  let data = "";
  for (const byte of bytes) data += String.fromCharCode(byte);
  return {
    src: "data:image/svg+xml;base64," + btoa(data),
    ratio: width / height,
  };
}
export function Figure({
  target,
  close,
  apply,
}: {
  target?: Item;
  close: () => void;
  apply: (figure: Item) => void;
}) {
  const [source, set] = useState(target?.diagramSource ?? dot);
  const [error, warn] = useState("");
  const [result, render] = useState<Awaited<ReturnType<typeof generate>>>();
  useEffect(() => {
    let active = true;
    render(undefined);
    warn("");
    const timer = setTimeout(
      () =>
        generate(source).then(
          (svg) => {
            if (active) render(svg);
          },
          (err) => {
            if (active) warn(String(err));
          },
        ),
      300,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [source]);
  return (
    <EditorDialog
      title="コードから作図"
      className="researchDialog"
      icon={Workflow}
      close={close}
    >
      <div className="researchActions">
        <label htmlFor="diagramSource">作図ソース</label>
        <b />
        <small>入力例</small>
        <button className="dialogButton" onClick={() => set(dot)}>
          Graphviz DOT
        </button>
        <button className="dialogButton" onClick={() => set(circuit)}>
          量子回路
        </button>
      </div>
      <textarea
        id="diagramSource"
        maxLength={12000}
        spellCheck={false}
        aria-label="作図ソース"
        value={source}
        onChange={(ev) => set(ev.target.value)}
      />
      <small>
        Quantikz は gate（短いラベル）・ctrl・targ・qw・meter に対応
      </small>
      {error && <small role="alert">{error}</small>}
      {result && (
        <img
          alt="作図プレビュー"
          src={result.src}
          style={{ height: 170, objectFit: "contain" }}
        />
      )}
      <div className="dialogActions">
        <button onClick={close}>キャンセル</button>
        <button
          className="primary"
          disabled={!result}
          onClick={() => {
            if (!result) return;
            const w = Math.min(720, 400 * result.ratio),
              h = w / result.ratio;
            apply({
              ...(target ?? item("image", 100, 160, w, h)),
              value: result.src,
              diagramSource: source,
              crop: "contain",
            });
          }}
        >
          {target ? "図を更新" : "SVG を挿入"}
        </button>
      </div>
    </EditorDialog>
  );
}
