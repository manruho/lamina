import { useState, type PointerEvent } from "react";
import { Undo2, Redo2, Eraser } from "lucide-react";
import { Dialog } from "./DeckTools";
import { item, type Item, type Slide } from "./model";
import { Render } from "./Visual";
export type Stroke = { path: string; color: string; weight: number };

export function drawStroke(
  lines: Stroke[],
  point: string,
  color: string,
  weight: number,
  start: boolean,
) {
  if (start)
    return [...lines, { path: "M" + point + " L" + point, color, weight }];
  const last = lines.at(-1);
  return last
    ? [...lines.slice(0, -1), { ...last, path: last.path + " L" + point }]
    : lines;
}

export function inkImage(lines: Stroke[]) {
  const bounds = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const { path, color, weight } of lines) {
    const stroke = document.createElementNS(bounds.namespaceURI, "path");
    stroke.setAttribute("d", path);
    stroke.setAttribute("stroke", color);
    stroke.setAttribute("stroke-width", String(weight));
    if (weight > 10) stroke.setAttribute("opacity", "0.45");
    bounds.append(stroke);
    for (const pair of path.slice(1).split(" L")) {
      const [x, y] = pair.split(" ").map(Number);
      left = Math.min(left, x - weight);
      right = Math.max(right, x + weight);
      top = Math.min(top, y - weight);
      bottom = Math.max(bottom, y + weight);
    }
  }
  const w = right - left,
    h = bottom - top;
  bounds.setAttribute("viewBox", [left, top, w, h].join(" "));
  bounds.setAttribute("fill", "none");
  bounds.setAttribute("stroke-linecap", "round");
  bounds.setAttribute("stroke-linejoin", "round");
  bounds.setAttribute("preserveAspectRatio", "none");
  return {
    ...item(
      "image",
      left,
      top,
      w,
      h,
      "data:image/svg+xml;base64," +
        btoa(new XMLSerializer().serializeToString(bounds)),
    ),
    alt: "手描き",
  };
}
export function InkDialog({
  slide,
  width,
  close,
  save,
}: {
  slide: Slide;
  width: number;
  close: () => void;
  save: (t: Item) => void;
}) {
  const [lines, set] = useState<Stroke[]>([]);
  const [future, redo] = useState<Stroke[]>([]);
  const [color, paint] = useState("#265dea");
  const [weight, size] = useState(5);
  const [erase, remove] = useState(false);
  function point(ev: PointerEvent<SVGSVGElement>, start: boolean) {
    const svg = ev.currentTarget;
    if (
      !ev.isPrimary ||
      erase ||
      (!start && !svg.hasPointerCapture(ev.pointerId))
    )
      return;
    if (start) {
      svg.setPointerCapture(ev.pointerId);
      redo([]);
    }
    const r = svg.getBoundingClientRect();
    const pair =
      Math.round(((ev.clientX - r.x) * width) / r.width) +
      " " +
      Math.round(((ev.clientY - r.y) * 720) / r.height);
    set((before) => drawStroke(before, pair, color, weight, start));
  }
  return (
    <Dialog title="手描き" close={close}>
      <div className="row">
        <input
          type="color"
          aria-label="ペンの色"
          value={color}
          onChange={(ev) => {
            paint(ev.target.value);
            remove(false);
          }}
        />
        <select
          aria-label="ペンの太さ"
          value={weight}
          onChange={(ev) => {
            size(Number(ev.target.value));
            remove(false);
          }}
        >
          <option value={2}>細</option>
          <option value={5}>中</option>
          <option value={9}>太</option>
          <option value={22}>蛍光ペン</option>
        </select>
        <button
          title="消しゴム"
          className={erase ? "active" : ""}
          onClick={() => remove(!erase)}
        >
          <Eraser />
        </button>
        <button
          title="ひと筆戻す"
          disabled={!lines.length}
          onClick={() => {
            redo([...future, lines.at(-1)!]);
            set(lines.slice(0, -1));
          }}
        >
          <Undo2 />
        </button>
        <button
          title="やり直す"
          disabled={!future.length}
          onClick={() => {
            set([...lines, future.at(-1)!]);
            redo(future.slice(0, -1));
          }}
        >
          <Redo2 />
        </button>
        <button
          className="primary"
          disabled={!lines.length}
          onClick={() => save(inkImage(lines))}
        >
          描画を挿入
        </button>
      </div>
      <div
        className="screen"
        style={{
          background: slide.bg,
          aspectRatio: width + "/720",
          outline: "1px solid #d1dbeb",
        }}
      >
        <div
          className="paper"
          style={{
            position: "absolute",
            width,
            transform: "scale(calc(100cqw / " + width + "px))",
          }}
        >
          <Render s={slide} />
        </div>
        <svg
          className="ink pen"
          viewBox={"0 0 " + width + " 720"}
          onPointerDown={(ev) => point(ev, true)}
          onPointerMove={(ev) => point(ev, false)}
        >
          {lines.map(({ path, color, weight }, i) => (
            <path
              key={i}
              d={path}
              fill="none"
              stroke={color}
              strokeWidth={weight}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={weight > 10 ? 0.45 : 1}
              onPointerDown={() => {
                if (erase) {
                  set(lines.filter((_, j) => j !== i));
                  redo([]);
                }
              }}
            />
          ))}
        </svg>
      </div>
    </Dialog>
  );
}
