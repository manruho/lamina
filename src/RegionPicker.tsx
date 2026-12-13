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
    </div>
  );
}
