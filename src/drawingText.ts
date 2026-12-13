import { officeFont, fonts } from "./formatting";
import { type Item } from "./model";
import { segments } from "./runs";

const ns = "http://schemas.openxmlformats.org/drawingml/2006/main";
// Emit exactly one paragraph properties node per paragraph. Explicit zeroes
// turn off inherited bold/italic on individual runs in Office.
export function writeParagraphs(doc: Document, body: Element, t: Item) {
  const a = (name: string, values: Record<string, string | number> = {}) => {
    const node = doc.createElementNS(ns, "a:" + name);
    for (const [key, value] of Object.entries(values))
      node.setAttribute(key, String(value));
    return node;
  };
  for (const p of Array.from(body.children))
    if (p.localName === "p") p.remove();
  const pieces = segments(t);
  const typeface = officeFont(t.font);
  let start = 0,
    runIndex = 0;
  for (const line of t.value.split("\n")) {
    const end = start + line.length;
    const p = a("p"),
      props = a("pPr", {
        algn: { left: "l", center: "ctr", right: "r" }[t.align],
      });
    for (const name of ["lnSpc", "spcBef", "spcAft"]) {
      const space = a(name);
      space.append(
        a("spcPts", {
          val:
            name === "lnSpc"
              ? Math.round(t.size * 75 * (t.lineHeight ?? 1.4))
              : 0,
        }),
      );
      props.append(space);
    }
    props.append(a("buNone"));
    p.append(props);
    while (pieces[runIndex]?.end <= start) runIndex++;
    for (let i = runIndex; i < pieces.length && pieces[i].start < end; i++) {
      const r = pieces[i];
      const run = a("r");
      const styles = a("rPr", {
        lang: "ja-JP",
        sz: Math.max(100, Math.min(400000, Math.round(r.size * 75))),
        b: +!!r.bold,
        i: +!!r.italic,
        strike: r.strike ? "sngStrike" : "noStrike",
        baseline:
          r.script === "super" ? 30000 : r.script === "sub" ? -25000 : 0,
        spc: Math.round((t.spacing ?? 0) * 75),
        u: r.underline ? "sng" : "none",
      });
      const fill = a("solidFill"),
        color = a("srgbClr", { val: r.color.slice(1) });
      if (t.opacity !== undefined)
        color.append(a("alpha", { val: Math.round(t.opacity * 100000) }));
      fill.append(color);
      styles.append(fill);
      if (r.highlight) {
        const mark = a("highlight");
        mark.append(a("srgbClr", { val: r.highlight.slice(1) }));
        styles.append(mark);
      }
      styles.append(a("latin", { typeface }), a("ea", { typeface }));
      const text = a("t");
      text.textContent = t.value.slice(
        Math.max(start, r.start),
        Math.min(end, r.end),
      );
      run.append(styles, text);
      p.append(run);
    }
    p.append(
      a("endParaRPr", {
        lang: "ja-JP",
        sz: Math.max(100, Math.min(400000, Math.round(t.size * 75))),
      }),
    );
    body.append(p);
    start = end + 1;
  }
}
export function formulaSource(t: Item, macros?: string) {
  const {
    kind,
    value,
    size,
    color,
    font,
    bold,
    italic,
    underline,
    script,
    strike,
    highlight,
    runs,
    align,
    lineHeight,
    spacing,
    opacity,
  } = t;
  return (
    "Lamina:v2:" +
    encodeURIComponent(
      JSON.stringify({
        kind,
        macros,
        ...(kind === "rect" || kind === "ellipse"
          ? {
              fillOpacity: t.fillOpacity,
              labelColor: t.labelColor,
              valign: t.valign,
              preset: t.preset,
              stroke: t.stroke,
              borderColor: t.borderColor,
              noFill: t.noFill,
              radius: t.radius,
              shadow: t.shadow,
              flipX: t.flipX,
              flipY: t.flipY,
            }
          : {}),
        ...(kind === "chart"
          ? {
              xAxis: t.xAxis,
              yAxis: t.yAxis,
              regression: t.regression,
              errorBars: t.errorBars,
              chartType: t.chartType,
            }
          : {}),
        language: t.language,
        highlights: t.highlights,
        theorem: t.theorem,
        value,
        size,
        color,
        font,
        bold,
        italic,
        underline,
        script,
        strike,
        highlight,
        runs,
        align,
        lineHeight,
        spacing,
        opacity,
      }),
    )
  );
}
export function restoreSource(
  el: Item,
  alt: string,
  scale: number,
  macros?: string,
): string | undefined {
  const info = JSON.parse(decodeURIComponent(alt.slice("Lamina:v2:".length)));
  if (
    !["math", "text", "chart", "ellipse", "rect"].includes(info.kind) ||
    typeof info.value !== "string" ||
    (info.macros !== undefined &&
      (typeof info.macros !== "string" ||
        info.macros.length > 8000 ||
        (macros && macros !== info.macros)))
  )
    throw Error("source");
  const {
    kind,
    value,
    size,
    color,
    font,
    bold,
    italic,
    underline,
    script,
    strike,
    highlight,
    align,
    lineHeight,
    spacing,
    opacity,
  } = info;
  Object.assign(el, {
    ...(kind === "rect" || kind === "ellipse"
      ? {
          fillOpacity: info.fillOpacity,
          labelColor: info.labelColor,
          valign: info.valign,
          preset: info.preset,
          stroke: info.stroke * scale || undefined,
          borderColor: info.borderColor,
          noFill: !!info.noFill,
          radius: info.radius * scale || undefined,
          shadow: !!info.shadow,
          flipX: !!info.flipX,
          flipY: !!info.flipY,
        }
      : {}),
    ...(kind === "chart"
      ? {
          xAxis: info.xAxis,
          yAxis: info.yAxis,
          regression: info.regression,
          errorBars: info.errorBars,
          chartType: info.chartType,
        }
      : {}),
    kind,
    value,
    size: size * scale,
    color,
    font,
    bold,
    italic,
    underline,
    script,
    strike,
    highlight,
    align,
    lineHeight,
    spacing,
    opacity,
    inlineTex: !info.language,
    language: info.language,
    highlights: info.highlights,
    theorem: info.theorem,
  });
  if (Array.isArray(info.runs))
    el.runs = info.runs.map(
      ({
        start,
        end,
        size,
        color,
        bold,
        italic,
        underline,
        script,
        strike,
        highlight,
      }: NonNullable<Item["runs"]>[number]) => ({
        start,
        end,
        size: size * scale,
        color,
        bold,
        italic,
        underline,
        script,
        strike,
        highlight,
      }),
    );
  return info.macros;
}
