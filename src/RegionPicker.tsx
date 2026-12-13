import { useRef, type PointerEvent } from "react";
import type { Region } from "./model";

export function regionStyle(r: Region) {
  return {
    left: r.x * 100 + "%",
    top: r.y * 100 + "%",
    width: r.w * 100 + "%",
    height: r.h * 100 + "%",
  };
}

export function RegionPicker({
  src,
  region,
  select,
}: {
  src: string;
  region?: Region;
  select: (v?: Region) => void;
}) {
  const origin = useRef<{ x: number; y: number } | null>(null);
  function point(ev: PointerEvent<HTMLDivElement>) {
    const rect = ev.currentTarget.getBoundingClientRect();
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    return {
      x: clamp((ev.clientX - rect.left) / rect.width),
      y: clamp((ev.clientY - rect.top) / rect.height),
    };
  }
  function update(ev: PointerEvent<HTMLDivElement>) {
    const start = origin.current;
    if (!start) return;
    const end = point(ev);
    const w = Math.abs(end.x - start.x),
      h = Math.abs(end.y - start.y);
    select(
      w < 0.005 || h < 0.005
        ? undefined
        : { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), w, h },
    );
  }
  return (
    <div
      className="regionPicker"
      role="group"
      tabIndex={0}
      aria-label="範囲選択。Enterで中央を選択、矢印で移動、Shiftと矢印でサイズ変更、Deleteで解除"
      onKeyDown={(ev) => {
        const { key, shiftKey } = ev;
        if (
          ![
            "Enter",
            " ",
            "Delete",
            "ArrowLeft",
            "ArrowRight",
            "ArrowUp",
            "ArrowDown",
          ].includes(key)
        )
          return;
        ev.preventDefault();
        ev.stopPropagation();
        if (key === "Delete") return select();
        const center = { x: 0.25, y: 0.25, w: 0.5, h: 0.5 };
        if (key === "Enter" || key === " ") return select(center);
        const { x, y, w, h } = region ?? center;
        const dx =
          key === "ArrowLeft" ? -0.01 : key === "ArrowRight" ? 0.01 : 0;
        const dy = key === "ArrowUp" ? -0.01 : key === "ArrowDown" ? 0.01 : 0;
        if (shiftKey) {
          select({
            x,
            y,
            w: Math.min(1 - x, Math.max(0.005, w + dx)),
            h: Math.min(1 - y, Math.max(0.005, h + dy)),
          });
        } else {
          select({
            x: Math.min(1 - w, Math.max(0, x + dx)),
            y: Math.min(1 - h, Math.max(0, y + dy)),
            w,
            h,
          });
        }
      }}
      onPointerDown={(ev) => {
        if (ev.button !== 0 || !ev.isPrimary) return;
        ev.currentTarget.setPointerCapture(ev.pointerId);
        origin.current = point(ev);
        select();
      }}
      onPointerMove={(ev) => {
        if (ev.isPrimary) update(ev);
      }}
      onPointerUp={(ev) => {
        if (ev.isPrimary) {
          update(ev);
          origin.current = null;
        }
      }}
      onLostPointerCapture={() => (origin.current = null)}
    >
      <img src={src} draggable={false} alt="範囲をドラッグして選択" />
      {region && <span style={regionStyle(region)} />}
      <small>
        Enter で選択 · 矢印で移動 · Shift＋矢印でサイズ変更 · Delete で解除
      </small>
    </div>
  );
}
