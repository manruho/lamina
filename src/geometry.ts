import { type Item, uid } from "./model";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const frame = (x: number, y: number, x2: number, y2: number): Box => ({
  x: Math.min(x, x2),
  y: Math.min(y, y2),
  w: Math.abs(x - x2),
  h: Math.abs(y - y2),
});
export function bounds(items: Box[]): Box {
  const x = Math.min(...items.map((t) => t.x)),
    y = Math.min(...items.map((t) => t.y));
  return {
    x,
    y,
    w: Math.max(...items.map((t) => t.x + t.w)) - x,
    h: Math.max(...items.map((t) => t.y + t.h)) - y,
  };
}
export function placeInSpace(items: Item[], existing: Item[], width: number) {
  const obj = bounds(items);
  const { x, y, w, h } = obj;
  const obstacles = existing.filter(
    (t) => !t.hidden && t.w * t.h < width * 720 * 0.85,
  );
  const cost = (x: number, y: number) =>
    obstacles.reduce((total, t) => {
      const overlapX = Math.max(
        0,
        Math.min(x + w + 10, t.x + t.w) - Math.max(x - 10, t.x),
      );
      const overlapY = Math.max(
        0,
        Math.min(y + h + 10, t.y + t.h) - Math.max(y - 10, t.y),
      );
      return total + overlapX * overlapY;
    }, 0);
  let score = cost(obj.x, obj.y);
  if (score > 0) {
    search: for (let y = 60; y < 720 - h - 20; y += 20)
      for (let x = 70; x < width - w - 20; x += 20) {
        const next = cost(x, y);
        if (next < score) {
          obj.x = x;
          obj.y = y;
          score = next;
        }
        if (score === 0) break search;
      }
  }
  return items.map((t) => ({ ...t, x: t.x + obj.x - x, y: t.y + obj.y - y }));
}
export function rotated(t: Item): Box {
  const r = (t.angle * Math.PI) / 180,
    c = Math.abs(Math.cos(r)),
    s = Math.abs(Math.sin(r));
  const w = c * t.w + s * t.h,
    h = s * t.w + c * t.h;
  return { x: t.x + (t.w - w) / 2, y: t.y + (t.h - h) / 2, w, h };
}
export const locked = (t: Item) => t.locked ?? t.kind === "wave";
export function expand(items: Item[], ids: string[]) {
  const groups = new Set(
    items.filter((t) => ids.includes(t.id) && t.group).map((t) => t.group),
  );
  return items
    .filter(
      (t) =>
        !locked(t) && !t.hidden && (ids.includes(t.id) || groups.has(t.group)),
    )
    .map((t) => t.id);
}
export function cloneSet(items: Item[], targets?: Map<string, string>) {
  const groups = new Map<string, string>();
  const ids = new Map(items.map((t) => [t.id, targets?.get(t.id) ?? uid()]));
  return items.map((t) => {
    if (t.group && !groups.has(t.group)) groups.set(t.group, uid());
    return {
      ...t,
      group: t.group ? groups.get(t.group) : undefined,
      id: ids.get(t.id)!,
      cellLink: t.cellLink && {
        ...t.cellLink,
        source:
          ids.get(t.cellLink.source) ??
          targets?.get(t.cellLink.source) ??
          t.cellLink.source,
      },
      xref: t.xref
        ? (ids.get(t.xref) ?? targets?.get(t.xref) ?? t.xref)
        : undefined,
      from: t.from && t.to && ids.has(t.to) ? ids.get(t.from) : undefined,
      to: t.to && t.from && ids.has(t.from) ? ids.get(t.to) : undefined,
    };
  });
}
export function arrange(
  items: Item[],
  ids: string[],
  width: number,
  action: number,
) {
  const sets = new Map<string, Item[]>();
  for (const t of items.filter((t) => ids.includes(t.id) && !t.from)) {
    const k = t.group || t.id;
    sets.set(k, [...(sets.get(k) ?? []), t]);
  }
  const blocks = Array.from(sets.values(), (group) => ({
    group,
    box: bounds(group.map(rotated)),
  }));
  if (!blocks.length) return items;
  if (action >= 6 && blocks.length < 3) return items;
  const area =
    blocks.length === 1
      ? { x: 0, y: 0, w: width, h: 720 }
      : bounds(blocks.map((b) => b.box));
  const pos = action < 3 || action === 6 ? "x" : "y",
    size = pos === "x" ? "w" : "h";
  blocks.sort((a, b) => a.box[pos] - b.box[pos]);
  const offsets = new Map<Item, number>();
  const gap =
    (area[size] - blocks.reduce((a, b) => a + b.box[size], 0)) /
    Math.max(1, blocks.length - 1);
  let cursor = area[pos];
  for (const { group, box } of blocks) {
    const target =
      action >= 6
        ? cursor
        : area[pos] + ((area[size] - box[size]) * (action % 3)) / 2;
    group.forEach((t) => offsets.set(t, target - box[pos]));
    cursor += gap + box[size];
  }
  return items.map((t) =>
    offsets.has(t) ? { ...t, [pos]: t[pos] + offsets.get(t)! } : t,
  );
}
export function snapAxis(
  start: number,
  length: number,
  delta: number,
  refs: number[],
  tolerance: number,
) {
  let offset = tolerance,
    guide: number | undefined;
  for (const edge of [start, start + length / 2, start + length]) {
    for (const ref of refs) {
      const diff = ref - edge - delta;
      if (Math.abs(diff) < Math.abs(offset)) {
        guide = ref;
        offset = diff;
      }
    }
  }
  return {
    value: guide === undefined ? Math.round(delta) : delta + offset,
    guide,
  };
}
export function resize(
  t: Item,
  mode: string,
  dx: number,
  dy: number,
  keep: boolean,
) {
  const rad = (t.angle * Math.PI) / 180,
    c = Math.cos(rad),
    s = Math.sin(rad);
  const x = mode.includes("l") ? -1 : mode.includes("r") ? 1 : 0;
  const y = mode.includes("t") ? -1 : mode.includes("b") ? 1 : 0;
  let w = Math.max(4, t.w + x * (c * dx + s * dy)),
    h = Math.max(4, t.h + y * (-s * dx + c * dy));
  if (keep && x && y) {
    const factor = Math.max(w / t.w, h / t.h);
    w = t.w * factor;
    h = t.h * factor;
  }
  const a = (x * (w - t.w)) / 2,
    b = (y * (h - t.h)) / 2;
  return {
    ...t,
    w,
    h,
    x: t.x + (t.w - w) / 2 + a * c - b * s,
    y: t.y + (t.h - h) / 2 + a * s + b * c,
  };
}

export type EqualGap = {
  axis: "x" | "y";
  starts: number[];
  gap: number;
  cross: number;
};
// Compare only adjacent, non-overlapping neighbours in the same row or column.
export function spaceSnap(
  axis: "x" | "y",
  box: Box,
  dx: number,
  dy: number,
  others: Box[],
  tolerance: number,
) {
  const horizontal = axis === "x",
    prop = horizontal ? "w" : "h",
    cross = horizontal ? "y" : "x",
    depth = horizontal ? "h" : "w";
  const target = box[axis] + (horizontal ? dx : dy),
    length = box[prop];
  const mid = box[cross] + (horizontal ? dy : dx) + box[depth] / 2;
  const neighbours = others.filter(
    (b) => b[cross] <= mid && b[cross] + b[depth] >= mid,
  );
  const left = neighbours
    .filter((b) => b[axis] + b[prop] <= target)
    .sort((a, b) => b[axis] + b[prop] - a[axis] - a[prop]);
  const right = neighbours
    .filter((b) => b[axis] >= target + length)
    .sort((a, b) => a[axis] - b[axis]);
  let best: { value: number; marker: EqualGap } | undefined;
  let distance = tolerance;
  function candidate(position: number, gap: number, starts: number[]) {
    const diff = Math.abs(position - target);
    if (gap < 4 || diff >= distance) return;
    distance = diff;
    best = {
      value: position - box[axis],
      marker: { axis, starts, gap, cross: mid },
    };
  }
  const [a, b] = left,
    [c, d] = right;
  if (a && c) {
    const x = a[axis] + a[prop],
      gap = (c[axis] - x - length) / 2;
    candidate(x + gap, gap, [x, c[axis] - gap]);
  }
  if (a && b) {
    const x = b[axis] + b[prop],
      gap = a[axis] - x,
      end = a[axis] + a[prop];
    candidate(end + gap, gap, [x, end]);
  }
  if (c && d) {
    const x = c[axis] + c[prop],
      gap = d[axis] - x;
    candidate(c[axis] - gap - length, gap, [c[axis] - gap, x]);
  }
  return best;
}
