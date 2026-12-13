import type { Axis } from "./model";
export function errorBarProblem(rows: string[][]) {
  const width = rows[0].length;
  if (width < 3 || width % 2 === 0 || rows.some((row) => row.length > width))
    return "先頭列の後に、測定値と誤差の列をペアで入力してください。";
  for (let i = 1; i < rows.length; i++) {
    for (let col = 2; col < width; col += 2) {
      const v = rows[i][col]?.trim();
      if (v && (!Number.isFinite(+v) || +v < 0))
        return (
          i +
          1 +
          "行 " +
          (col + 1) +
          "列の誤差は 0 以上の数値か空欄にしてください。"
        );
    }
  }
  return "";
}
export function validAxis(a?: Axis) {
  return (
    a === undefined ||
    (!!a &&
      typeof a === "object" &&
      !Array.isArray(a) &&
      (a.title === undefined || typeof a.title === "string") &&
      (a.log === undefined || typeof a.log === "boolean") &&
      [a.min, a.max].every(
        (v) => v === undefined || (Number.isFinite(v) && (!a.log || v > 0)),
      ) &&
      (a.min === undefined || a.max === undefined || a.min < a.max))
  );
}
export function scale(
  data: number[],
  axis?: Axis,
  zero = false,
  logBaseline = false,
) {
  const log = axis?.log;
  const transform = (v: number) => (log ? (v > 0 ? Math.log10(v) : NaN) : v);
  const inverse = (v: number) => (log ? 10 ** v : v);
  const values = data.map(transform).filter(Number.isFinite);
  if (zero && !log) values.push(0);
  let low =
    axis?.min !== undefined
      ? transform(axis.min)
      : values.reduce((a, b) => Math.min(a, b), Infinity);
  let high =
    axis?.max !== undefined
      ? transform(axis.max)
      : values.reduce((a, b) => Math.max(a, b), -Infinity);
  if (log && logBaseline && axis?.min === undefined) low = Math.ceil(low) - 1;
  if (!Number.isFinite(low)) low = Number.isFinite(high) ? high - 1 : 0;
  if (!Number.isFinite(high)) high = low + 1;
  if (high <= low) {
    const gap = log ? 1 : Math.abs(low) * 0.1 || 1;
    if (axis?.max !== undefined) low = high - gap;
    else if (axis?.min !== undefined || zero) high = low + gap;
    else {
      low -= gap;
      high += gap;
    }
  }
  return {
    at: (v: number) => (transform(v) - low) / (high - low),
    value: (f: number) => inverse(low + (high - low) * f),
  };
}
// Centering first avoids losing the slope when x has a large offset.
export function linearFit(xs: number[], ys: number[]) {
  const pairs = ys
    .map((y, i) => [xs[i], y])
    .filter((p) => p.every(Number.isFinite));
  if (pairs.length < 2) return;
  const mean = (i: number) =>
    pairs.reduce((s, p) => s + p[i], 0) / pairs.length;
  const x0 = mean(0),
    y0 = mean(1);
  let xx = 0,
    xy = 0,
    yy = 0;
  for (const [x, y] of pairs) {
    xx += (x - x0) ** 2;
    yy += (y - y0) ** 2;
    xy += (x - x0) * (y - y0);
  }
  const m = xy / xx,
    b = y0 - m * x0;
  if (!Number.isFinite(m) || !Number.isFinite(b)) return;
  const r2 = yy === 0 ? undefined : Math.min(1, (xy / xx) * (xy / yy));
  return { m, b, r2, at: (x: number) => y0 + m * (x - x0) };
}
