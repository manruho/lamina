import { textColor, hasText, isNode } from "./diagram";
import type { Item, Run } from "./model";
type Marks = Omit<Run, "start" | "end">;
export function base(t: Item): Marks {
  return {
    size: t.size,
    color: textColor(t),
    bold: t.bold,
    italic: !!t.italic,
    underline: !!t.underline,
    strike: t.strike,
    script: t.script,
    highlight: t.highlight,
  };
}
function same(a: Marks, b: Marks) {
  return (
    a.size === b.size &&
    a.color === b.color &&
    a.bold === b.bold &&
    a.italic === b.italic &&
    !!a.strike === !!b.strike &&
    (a.script || "normal") === (b.script || "normal") &&
    (a.highlight || "") === (b.highlight || "") &&
    a.underline === b.underline
  );
}
export function segments(t: Item) {
  const rows: Run[] = [];
  let start = 0;
  for (const run of t.runs ?? []) {
    if (run.start > start) rows.push({ ...base(t), start, end: run.start });
    rows.push(run);
    start = run.end;
  }
  if (start < t.value.length)
    rows.push({ ...base(t), start, end: t.value.length });
  return rows;
}
function normalize(t: Item, runs: Run[]) {
  const result: Run[] = [];
  for (const r of runs) {
    if (r.start >= r.end || same(r, base(t))) continue;
    const prev = result.at(-1);
    if (prev && prev.end === r.start && same(prev, r)) prev.end = r.end;
    else result.push({ ...r });
  }
  return result.length ? result : undefined;
}
export function format(
  t: Item,
  start: number,
  end: number,
  marks: Partial<Marks>,
) {
  const runs: Run[] = [];
  for (const r of segments(t)) {
    if (r.end <= start || r.start >= end) runs.push(r);
    else {
      if (r.start < start) runs.push({ ...r, end: start });
      runs.push({
        ...r,
        ...marks,
        start: Math.max(start, r.start),
        end: Math.min(end, r.end),
      });
      if (r.end > end) runs.push({ ...r, start: end });
    }
  }
  return normalize(t, runs);
}
export function patchItem(t: Item, a: Partial<Item>): Item {
  const next = { ...t, ...a };
  if (!t.runs || !hasText(t) || "runs" in a) return next;
  if (t.value !== next.value) {
    const before = t.value,
      after = next.value,
      delta = after.length - before.length;
    let x = 0,
      y = before.length;
    while (x < Math.min(after.length, before.length) && before[x] === after[x])
      x++;
    while (y > x && y + delta > x && before[y - 1] === after[y + delta - 1])
      y--;
    const runs = segments(t);
    const caret = runs.find(
      (r) =>
        r.start <= (y > x ? x : Math.max(0, x - 1)) &&
        r.end > (y > x ? x : Math.max(0, x - 1)),
    );
    next.runs = normalize(next, [
      ...runs
        .filter((r) => r.start < x)
        .map((r) => ({ ...r, end: Math.min(x, r.end) })),
      { ...(caret ?? base(t)), start: x, end: y + delta },
      ...runs
        .filter((r) => r.end > y)
        .map((r) => ({
          ...r,
          start: Math.max(y, r.start) + delta,
          end: r.end + delta,
        })),
    ]);
  } else {
    const marks: Partial<Marks> = {};
    for (const key of [
      "color",
      "size",
      "bold",
      "italic",
      "underline",
      "script",
      "strike",
      "highlight",
    ] as const)
      if (key === "color" && isNode(t)) {
        if ("labelColor" in a) marks.color = textColor(next);
      } else if (key in a) Object.assign(marks, { [key]: a[key] });
    next.runs = normalize(
      next,
      t.runs.map((r) => ({ ...r, ...marks })),
    );
  }
  return next;
}
