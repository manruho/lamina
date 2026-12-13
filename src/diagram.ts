import { type Item, item, ink } from "./model";
import { shapes } from "./shapes";

export const isNode = (t: Item) => t.kind === "rect" || t.kind === "ellipse";
export const hasText = (t: Item) => isNode(t) || t.kind === "text";
export function contrastingText(background: string, dark = ink) {
  const rgb = parseInt(background.slice(1), 16);
  return (rgb >> 16) * 0.299 +
    ((rgb >> 8) & 255) * 0.587 +
    (rgb & 255) * 0.114 >
    155
    ? dark
    : "#ffffff";
}
export function textColor(t: Item) {
  if (!isNode(t)) return t.color;
  return (
    t.labelColor ??
    (t.noFill || (t.fillOpacity ?? 1) < 0.45 ? ink : contrastingText(t.color))
  );
}
type Point = { x: number; y: number };
const center = (t: Item) => ({ x: t.x + t.w / 2, y: t.y + t.h / 2 });
function local(t: Item, p: Point) {
  const { x, y } = center(t),
    angle = (t.angle * Math.PI) / 180;
  return {
    x:
      (((p.x - x) * Math.cos(angle) + (p.y - y) * Math.sin(angle)) /
        Math.max(0.01, t.w / 2)) *
      (t.flipX ? -1 : 1),
    y:
      (((p.y - y) * Math.cos(angle) - (p.x - x) * Math.sin(angle)) /
        Math.max(0.01, t.h / 2)) *
      (t.flipY ? -1 : 1),
  };
}
function polygon(t: Item) {
  return shapes[t.preset!][1]
    .split(" ")
    .map((pair) => pair.split(",").map((n) => Number(n) / 50 - 1));
}
export function hit(t: Item, p: Point) {
  const { x, y } = local(t, p);
  if (!isNode(t) || t.hidden || Math.max(Math.abs(x), Math.abs(y)) > 1)
    return false;
  if (t.kind === "ellipse") return Math.hypot(x, y) <= 1;
  if (t.preset) {
    const pts = polygon(t);
    let inside = false;
    for (const [i, [a, b]] of pts.entries()) {
      const [u, v] = pts[(i + 1) % pts.length];
      if (b > y !== v > y && x < a + ((y - b) * (u - a)) / (v - b))
        inside = !inside;
    }
    return inside;
  }
  const r = Math.min(t.radius ?? 0, t.w / 2, t.h / 2);
  return (
    r <= 0 ||
    Math.hypot(
      Math.max(0, r - ((1 - Math.abs(x)) * t.w) / 2),
      Math.max(0, r - ((1 - Math.abs(y)) * t.h) / 2),
    ) <= r
  );
}
// Intersect a ray from the centre with the rotated shape in local coordinates.
export function edge(t: Item, p: Point) {
  const mid = center(t),
    { x, y } = local(t, p);
  let f =
    1 /
    Math.max(
      0.001,
      t.kind === "ellipse"
        ? Math.hypot(x, y)
        : Math.max(Math.abs(x), Math.abs(y)),
    );
  if (t.preset) {
    const pts = polygon(t);
    let distance = -1;
    for (const [i, [a, b]] of pts.entries()) {
      const [u, v] = pts[(i + 1) % pts.length],
        dx = u - a,
        dy = v - b,
        det = x * dy - y * dx;
      if (Math.abs(det) < 1e-9) continue;
      const r = (a * dy - b * dx) / det,
        s = (a * y - b * x) / det;
      if (s >= -1e-6 && s <= 1 + 1e-6 && r >= 0)
        distance = Math.max(distance, r);
    }
    if (distance >= 0) f = distance;
  }
  return { x: mid.x + (p.x - mid.x) * f, y: mid.y + (p.y - mid.y) * f };
}
export function join(t: Item, a: Item, b: Item) {
  const start = edge(a, center(b)),
    end = edge(b, center(a)),
    dx = end.x - start.x,
    dy = end.y - start.y;
  const w = Math.max(0.01, Math.hypot(dx, dy));
  return {
    ...t,
    from: a.id,
    to: b.id,
    x: (start.x + end.x - w) / 2,
    y: (start.y + end.y - t.h) / 2,
    w,
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}
export function connect(a: Item, b: Item) {
  return join(
    { ...item("arrow", 0, 0, 1, 22, "", 24, "#486490"), stroke: 4 },
    a,
    b,
  );
}
export function route(items: Item[]) {
  if (!items.some((t) => t.from)) return items;
  const nodes = new Map(items.filter(isNode).map((t) => [t.id, t]));
  return items.flatMap((t) => {
    if (!t.from || !t.to) return [t];
    const a = nodes.get(t.from),
      b = nodes.get(t.to);
    return a && b ? [join(t, a, b)] : [];
  });
}
export function diagram(kind: string, width: number, accent: string) {
  const ratio = width / 1280;
  const node = (
    label: string,
    x: number,
    y: number,
    fill = accent,
    shape: Item["kind"] = "rect",
  ): Item => ({
    ...item(
      shape,
      (x - 112) * ratio,
      y - 48,
      224 * ratio,
      96,
      label,
      30 * ratio,
      fill,
      true,
    ),
    align: "center",
    radius: 14,
  });
  const root = node("研究課題", 640, 185);
  let nodes: Item[], links: number[][];
  if (kind === "tree") {
    nodes = [
      root,
      node("仮説 A", 240, 468, "#157b79"),
      node("仮説 B", 640, 468, "#157b79"),
      node("仮説 C", 1040, 468, "#157b79"),
    ];
    links = [
      [0, 1],
      [0, 2],
      [0, 3],
    ];
  } else if (kind === "cycle") {
    nodes = [
      node("仮説", 640, 160),
      node("実験", 1000, 364, "#127978"),
      node("分析", 640, 565, "#794cad"),
      node("考察", 280, 364, "#345280"),
    ];
    links = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ];
  } else if (kind === "decision") {
    nodes = [
      node("測定", 192, 360),
      {
        ...node("判定", 615, 360, "#345280"),
        preset: "diamond",
        y: 260,
        h: 200,
        w: 260 * ratio,
      },
      node("採用", 1050, 210, "#157b79"),
      node("再測定", 1050, 510, "#ad4263"),
    ];
    links = [
      [0, 1],
      [1, 2],
      [1, 3],
    ];
  } else {
    nodes = ["試料", "前処理", "測定", "解析"].map((v, i) =>
      node(v, 163 + 318 * i, 360, i === 3 ? "#157b79" : accent),
    );
    links = [
      [0, 1],
      [1, 2],
      [2, 3],
    ];
  }
  return [...links.map(([i, j]) => connect(nodes[i], nodes[j])), ...nodes];
}
