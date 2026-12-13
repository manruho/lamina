import { writeDiagram } from "./diagramXml";
import { isNode } from "./diagram";
import { officeFont, fonts } from "./formatting";
import { validAxis } from "./axes";
import { composed } from "./masters";
import { containsMath } from "./Formula";
import { isPreset } from "./shapes";
import { writeParagraphs, formulaSource } from "./drawingText";
import { raster } from "./raster";
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { type Deck, type Item, uid } from "./model";
export function pack(d: Deck) {
  const bytes = zipSync(
    { "presentation.json": strToU8(JSON.stringify(d)) },
    { level: 1 },
  );
  return new Blob([new Uint8Array(bytes)], { type: "application/zip" });
}
export function valid(d: Deck) {
  const reference = (v: unknown) =>
    !!v &&
    typeof v === "object" &&
    ["title", "authors", "year", "journal", "doi"].every(
      (k) => typeof (v as Record<string, unknown>)[k] === "string",
    );
  const color = (s: string) =>
    typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);
  function check(e: Item) {
    return (
      typeof e.id === "string" &&
      (e.diagramSource === undefined ||
        (e.kind === "image" &&
          typeof e.diagramSource === "string" &&
          e.diagramSource.length <= 12000)) &&
      (e.language === undefined ||
        (e.kind === "text" &&
          ["python", "cpp", "javascript", "rust", "julia"].includes(
            e.language,
          ))) &&
      (e.highlights === undefined || typeof e.highlights === "string") &&
      (e.theorem === undefined || typeof e.theorem === "boolean") &&
      (e.numberAs === undefined ||
        ["式", "図", "表", "定理", "定義", "補題", "証明"].includes(
          e.numberAs,
        )) &&
      (e.xref === undefined ||
        (e.kind === "text" && typeof e.xref === "string")) &&
      (e.numbered === undefined ||
        (typeof e.numbered === "boolean" && !!e.citation)) &&
      (e.citation === undefined ||
        (e.kind === "text" && reference(e.citation))) &&
      (e.link === undefined ||
        (typeof e.link === "string" && /^(#|https?:\/\/)/i.test(e.link))) &&
      [
        "text",
        "wave",
        "image",
        "rect",
        "ellipse",
        "math",
        "arrow",
        "line",
        "chart",
        "table",
      ].includes(e.kind) &&
      [e.x, e.y, e.w, e.h, e.size, e.angle].every(Number.isFinite) &&
      color(e.color) &&
      (e.fillOpacity === undefined ||
        (Number.isFinite(e.fillOpacity) &&
          e.fillOpacity >= 0 &&
          e.fillOpacity <= 1)) &&
      (e.labelColor === undefined || color(e.labelColor)) &&
      (e.valign === undefined ||
        ["top", "middle", "bottom"].includes(e.valign)) &&
      [e.dashed, e.both].every(
        (b) => b === undefined || typeof b === "boolean",
      ) &&
      ((e.from === undefined && e.to === undefined) ||
        (["line", "arrow"].includes(e.kind) &&
          typeof e.from === "string" &&
          typeof e.to === "string" &&
          e.from !== e.to)) &&
      e.w >= 0 &&
      e.h >= 0 &&
      e.w <= 100000 &&
      e.h <= 100000 &&
      e.size > 0 &&
      e.size <= 5000 &&
      (e.borderColor === undefined || color(e.borderColor)) &&
      (e.group === undefined || typeof e.group === "string") &&
      ["left", "center", "right"].includes(e.align) &&
      validAxis(e.xAxis) &&
      validAxis(e.yAxis) &&
      (e.regression === undefined || typeof e.regression === "boolean") &&
      (e.errorBars === undefined || typeof e.errorBars === "boolean") &&
      (e.chartType === undefined ||
        ["bar", "line", "area", "scatter", "pie", "heatmap"].includes(
          e.chartType,
        )) &&
      [e.stroke, e.lineHeight, e.opacity, e.radius].every(
        (v) => v === undefined || Number.isFinite(v),
      ) &&
      (e.animation === undefined ||
        ["slide", "zoom", "fade", "rise", "drop", "wipe"].includes(
          e.animation,
        )) &&
      (e.trigger === undefined ||
        ["click", "with", "after"].includes(e.trigger)) &&
      (e.cue === undefined || Number.isSafeInteger(e.cue)) &&
      (e.duration === undefined ||
        (Number.isFinite(e.duration) && e.duration > 0 && e.duration <= 5)) &&
      (e.delay === undefined ||
        (Number.isFinite(e.delay) && e.delay >= 0 && e.delay <= 10)) &&
      (e.exit === undefined || typeof e.exit === "boolean") &&
      typeof e.value === "string" &&
      (e.preset === undefined || isPreset(e.preset)) &&
      (e.runs === undefined ||
        (Array.isArray(e.runs) &&
          e.runs.every(
            (r, i) =>
              r &&
              Number.isInteger(r.start) &&
              Number.isInteger(r.end) &&
              r.start >= (e.runs?.[i - 1]?.end ?? 0) &&
              r.end > r.start &&
              r.end <= e.value.length &&
              color(r.color) &&
              Number.isFinite(r.size) &&
              r.size > 0,
          ))) &&
      [
        e.panX,
        e.panY,
        e.brightness,
        e.contrast,
        e.saturation,
        e.imageZoom,
      ].every(
        (v) => v === undefined || (Number.isFinite(v) && v >= 0 && v <= 200),
      ) &&
      (e.kind !== "image" ||
        /^data:image\/(png|jpg|jpeg|webp|gif|svg\+xml);base64,/.test(
          e.value,
        )) &&
      typeof e.font === "string" &&
      Object.hasOwn(fonts, e.font)
    );
  }
  return (
    d?.version === 1 &&
    (d.minutes === undefined || [5, 15, 30].includes(d.minutes)) &&
    (d.macros === undefined ||
      (typeof d.macros === "string" && d.macros.length <= 8000)) &&
    (d.references === undefined ||
      (Array.isArray(d.references) && d.references.every(reference))) &&
    (d.palette === undefined ||
      (Number.isInteger(d.palette) && d.palette >= 0 && d.palette < 6)) &&
    (d.paper === undefined
      ? [1280, 960].includes(d.width)
      : ["A0", "A1", "A4"].includes(d.paper) && d.width === 1018) &&
    typeof d.title === "string" &&
    Array.isArray(d.slides) &&
    d.slides.length > 0 &&
    (d.masters === undefined ||
      (Array.isArray(d.masters) &&
        d.masters.every((m) => typeof m?.name === "string"))) &&
    (d.defaultMaster === undefined ||
      d.masters?.some((m) => m.id === d.defaultMaster) === true) &&
    [...d.slides, ...(d.masters ?? [])].every(
      (s) =>
        typeof s.id === "string" &&
        (s.appendix === undefined || typeof s.appendix === "boolean") &&
        (s.exclude === undefined ||
          (Array.isArray(s.exclude) &&
            s.exclude.every((m) => [5, 15, 30].includes(m)))) &&
        [s.seconds, s.practice].every(
          (v) => v === undefined || (Number.isFinite(v) && v >= 0),
        ) &&
        (s.skip === undefined || typeof s.skip === "boolean") &&
        (s.masterId === undefined ||
          d.masters?.some((m) => m.id === s.masterId) === true) &&
        typeof s.notes === "string" &&
        color(s.bg) &&
        Array.isArray(s.items) &&
        s.items.every(check),
    )
  );
}
export async function unpack(file: Blob) {
  const data = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (f) =>
      f.name === "presentation.json" &&
      !!f.originalSize &&
      f.originalSize < 268435456,
  });
  const d = JSON.parse(strFromU8(data["presentation.json"]));
  if (!valid(d)) throw Error("invalid");
  return { ...d, id: uid() } as Deck;
}
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function powerPoint(d: Deck) {
  const { default: Pptx } = await import("pptxgenjs");
  const ppt = new Pptx();
  if (d.paper) {
    ppt.defineLayout({ name: "Poster", width: d.width / 96, height: 7.5 });
    ppt.layout = "Poster";
  } else ppt.layout = d.width === 1280 ? "LAYOUT_WIDE" : "LAYOUT_4x3";
  await document.fonts.ready;
  const nodes = document.querySelectorAll<HTMLElement>(".print .paper");
  for (const [i, node] of Array.from(nodes).entries()) {
    const p = ppt.addSlide();
    p.addImage({
      data: (await raster(node, 1.5)).toDataURL(),
      x: 0,
      y: 0,
      w: "100%",
      h: "100%",
    });
    p.addNotes(d.slides[i].notes);
  }
  await ppt.writeFile({ fileName: d.title + ".pptx" });
}

export async function editablePptx(deck: Deck) {
  const d = composed(deck);
  const [{ default: Pptx }, { rowsOf, mode, seriesColors }] = await Promise.all(
    [import("pptxgenjs"), import("./Data")],
  );
  const ppt = new Pptx();
  if (d.paper) {
    ppt.defineLayout({ name: "Poster", width: d.width / 96, height: 7.5 });
    ppt.layout = "Poster";
  } else ppt.layout = d.width === 1280 ? "LAYOUT_WIDE" : "LAYOUT_4x3";
  ppt.title = d.title;
  await document.fonts.ready;
  const nodes = document.querySelectorAll<HTMLElement>(".print .paper");
  for (const [i, s] of d.slides.entries()) {
    const p = ppt.addSlide();
    p.background = { color: s.bg.slice(1) };
    p.addNotes(s.notes);
    for (const [j, t] of s.items.filter((a) => !a.hidden).entries()) {
      const pos = { x: t.x / 96, y: t.y / 96, w: t.w / 96, h: t.h / 96 };
      const rotate = ((t.angle % 360) + 360) % 360;
      const color = t.color.slice(1);
      const transparency = Math.round(100 * (1 - (t.opacity ?? 1)));
      const fontSize = t.size * 0.75;
      const fontFace = officeFont(t.font);
      if (
        t.kind === "text" &&
        !t.language &&
        !t.theorem &&
        (t.inlineTex === false || !containsMath(t.value))
      ) {
        p.addText(t.value, {
          objectName: "LaminaText-" + j,
          ...pos,
          fontSize,
          fontFace,
          color,
          rotate,
          transparency,
          bold: t.bold,
          italic: t.italic,
          underline: t.underline ? { style: "sng" } : undefined,
          align: t.align,
          margin: 0,
          valign: "top",
          paraSpaceAfter: 0,
          paraSpaceBefore: 0,
          lineSpacing: fontSize * (t.lineHeight ?? 1.4),
          lang: "ja-JP",
        });
        continue;
      }
      if (isNode(t) && (!containsMath(t.value) || t.inlineTex === false)) {
        p.addShape(
          t.preset
            ? ppt.ShapeType[t.preset]
            : t.kind === "ellipse"
              ? ppt.ShapeType.ellipse
              : t.radius
                ? ppt.ShapeType.roundRect
                : ppt.ShapeType.rect,
          {
            ...pos,
            objectName: "LaminaDiagram-" + j,
            rotate,
            flipH: t.flipX,
            flipV: t.flipY,
            fill: t.noFill
              ? { type: "none" }
              : {
                  color,
                  transparency: Math.round(
                    100 * (1 - (t.opacity ?? 1) * (t.fillOpacity ?? 1)),
                  ),
                },
            line: t.stroke
              ? {
                  color: (t.borderColor ?? "#102142").slice(1),
                  width: t.stroke * 0.75,
                }
              : { transparency: 100 },
            shadow: t.shadow
              ? { type: "outer", opacity: 0.2, blur: 12, offset: 6, angle: 90 }
              : undefined,
          },
        );
        continue;
      }
      if (t.kind === "arrow" || t.kind === "line") {
        p.addShape(ppt.ShapeType.line, {
          ...pos,
          objectName: "LaminaDiagram-" + j,
          y: pos.y + pos.h / 2,
          h: 0,
          rotate,
          line: {
            color,
            width: (t.stroke ?? 4) * 0.75,
            transparency,
            dashType: t.dashed ? "dash" : "solid",
            beginArrowType:
              t.kind === "arrow" && t.both ? "triangle" : undefined,
            endArrowType: t.kind === "arrow" ? "triangle" : undefined,
          },
        });
        continue;
      }
      if (t.kind === "table" && !rotate) {
        const rows = rowsOf(t.value);
        const w = Math.max(...rows.map((r) => r.length));
        p.addTable(
          rows.map((r, i) =>
            Array.from({ length: w }, (_, j) => ({
              text: r[j] ?? "",
              options: {
                bold: i === 0,
                fill: { color: i ? "FFFFFF" : "E6EFFF" },
              },
            })),
          ),
          {
            ...pos,
            autoPage: false,
            fontSize,
            fontFace,
            color,
            align: "center",
            valign: "middle",
            rowH: pos.h / rows.length,
            border: { type: "solid", pt: 1, color: "AFBDD7" },
            margin: 0,
          },
        );
        continue;
      }
      if (t.kind === "chart" && !rotate) {
        const kind = mode(t);
        const [header, ...rows] = rowsOf(t.value);
        const labels = rows.map((r) => r[0]);
        const series = header
          .slice(1, kind === "pie" ? 2 : undefined)
          .map((name, k) => ({
            name,
            labels,
            values: rows.map((row) =>
              row[k + 1]?.trim() ? Number(row[k + 1]) : NaN,
            ),
          }));
        if (kind === "scatter")
          series.unshift({
            name: header[0],
            labels,
            values: labels.map((x) => (x?.trim() ? Number(x) : NaN)),
          });
        if (
          kind !== "heatmap" &&
          !t.errorBars &&
          !(kind === "scatter" && (t.regression || t.xAxis?.log)) &&
          !(kind !== "pie" && t.yAxis?.log) &&
          rows.length &&
          series.length > (kind === "scatter" ? 1 : 0) &&
          series.every((data) => data.values.every(Number.isFinite))
        ) {
          p.addChart(ppt.ChartType[kind], series, {
            ...pos,
            ...(kind === "pie"
              ? {}
              : {
                  catAxisTitle: t.xAxis?.title,
                  showCatAxisTitle: !!t.xAxis?.title,
                  valAxisTitle: t.yAxis?.title,
                  showValAxisTitle: !!t.yAxis?.title,
                  valAxisMinVal: t.yAxis?.min,
                  valAxisMaxVal: t.yAxis?.max,
                  ...(kind === "scatter"
                    ? {
                        catAxisMinVal: t.xAxis?.min,
                        catAxisMaxVal: t.xAxis?.max,
                      }
                    : {}),
                }),
            barDir: "col",
            barGrouping: "clustered",
            chartColors: seriesColors(t.color).map((c) => c.slice(1)),
            showLegend: true,
            legendPos: "t",
            showPercent: kind === "pie",
          });
          continue;
        }
      }
      const node = nodes[i].children[j] as HTMLElement;
      const canvas = await raster(node, 2, true);
      const data = canvas.toDataURL();
      if (!data.startsWith("data:image/png"))
        throw Error("画像に変換できません");
      const w = Number(canvas.dataset.logicalWidth) / 96,
        h = Number(canvas.dataset.logicalHeight) / 96;
      p.addImage({
        x: pos.x + (pos.w - w) / 2,
        y: pos.y + (pos.h - h) / 2,
        w,
        h,
        data,
        rotate,
        objectName: isNode(t) ? "LaminaDiagram-" + j : undefined,
        altText:
          isNode(t) ||
          t.kind === "chart" ||
          t.kind === "math" ||
          t.kind === "text"
            ? formulaSource(
                t,
                t.kind === "math" ||
                  (t.kind !== "chart" &&
                    t.inlineTex !== false &&
                    containsMath(t.value))
                  ? d.macros
                  : undefined,
              )
            : t.kind,
      });
    }
  }
  // PptxGenJS assigns IDs to tables independently from other objects and
  // applies the wrong unit conversion to negative table coordinates.
  const archive = unzipSync(
    new Uint8Array(
      (await ppt.write({ outputType: "arraybuffer" })) as ArrayBuffer,
    ),
  );
  for (const [i, s] of d.slides.entries()) {
    const path = "ppt/slides/slide" + (i + 1) + ".xml";
    const xml = new DOMParser().parseFromString(
      strFromU8(archive[path]),
      "application/xml",
    );
    if (xml.querySelector("parsererror")) throw Error("PPTX XML");
    const ids = Array.from(xml.getElementsByTagNameNS("*", "cNvPr"));
    ids.forEach((el, j) => el.setAttribute("id", String(j + 1)));
    const visible = s.items.filter((t) => !t.hidden);
    writeDiagram(xml, ids, visible);
    for (const el of ids) {
      const match = el.getAttribute("name")?.match(/^LaminaText-(\d+)$/);
      if (!match) continue;
      const t = visible[+match[1]];
      const body = el.parentElement?.parentElement?.getElementsByTagNameNS(
        "*",
        "txBody",
      )[0];
      if (t?.runs && body) writeParagraphs(xml, body, t);
    }

    const tables = s.items.filter(
      (t) => !t.hidden && t.kind === "table" && t.angle % 360 === 0,
    );
    Array.from(xml.getElementsByTagNameNS("*", "tbl")).forEach((el, j) => {
      const off =
        el.parentElement?.parentElement?.parentElement?.getElementsByTagNameNS(
          "*",
          "off",
        )[0];
      const table = tables[j];
      if (off && table) {
        off.setAttribute("x", String(Math.round(table.x * 9525)));
        off.setAttribute("y", String(Math.round(table.y * 9525)));
      }
    });
    archive[path] = strToU8(new XMLSerializer().serializeToString(xml));
  }
  download(
    new Blob([new Uint8Array(zipSync(archive, { level: 1 }))], {
      type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    }),
    d.title + ".pptx",
  );
}

export async function exportImage(d: Deck, n: number) {
  const canvas = await raster(
    document.querySelectorAll<HTMLElement>(".print .paper")[n],
  );
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve),
  );
  if (!blob) throw Error("PNG");
  download(blob, d.title + "-" + (n + 1) + ".png");
}
