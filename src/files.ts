import { palettes } from "./themes";
import { jumpAction } from "./navigation";
import { writeShow, writeLinks, writeCustomShows } from "./showXml";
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
  function validMarks(e: Pick<Item, "strike" | "script" | "highlight">) {
    return (
      (e.strike === undefined || typeof e.strike === "boolean") &&
      (e.script === undefined ||
        ["normal", "super", "sub"].includes(e.script)) &&
      (e.highlight === undefined || e.highlight === "" || color(e.highlight))
    );
  }
  function check(e: Item) {
    return (
      typeof e.id === "string" &&
      validMarks(e) &&
      (e.derivation === undefined ||
        (e.kind === "math" &&
          Array.isArray(e.derivation) &&
          e.derivation.every((v) => typeof v === "string"))) &&
      (e.cellLink === undefined ||
        (e.kind === "text" &&
          typeof e.cellLink?.source === "string" &&
          Number.isSafeInteger(e.cellLink.row) &&
          e.cellLink.row >= 0 &&
          Number.isSafeInteger(e.cellLink.column) &&
          e.cellLink.column >= 0 &&
          typeof e.cellLink.before === "string" &&
          typeof e.cellLink.after === "string")) &&
      (e.paperSource === undefined ||
        (e.kind === "image" &&
          typeof e.paperSource?.name === "string" &&
          typeof e.paperSource.figure === "string" &&
          Number.isSafeInteger(e.paperSource.page) &&
          e.paperSource.page > 0 &&
          typeof e.paperSource.snapshot === "string" &&
          /^data:image\/jpeg;base64,/.test(e.paperSource.snapshot) &&
          (["x", "y", "w", "h"] as const).every((key) => {
            const value = e.paperSource?.region?.[key];
            return (
              value !== undefined &&
              Number.isFinite(value) &&
              value >= 0 &&
              value <= 1
            );
          }) &&
          e.paperSource.region.w > 0 &&
          e.paperSource.region.h > 0 &&
          e.paperSource.region.x + e.paperSource.region.w <= 1.000001 &&
          e.paperSource.region.y + e.paperSource.region.h <= 1.000001)) &&
      (e.spacing === undefined ||
        (Number.isFinite(e.spacing) && e.spacing >= -5 && e.spacing <= 50)) &&
      (e.tableHeader === undefined || color(e.tableHeader)) &&
      [e.banded, e.firstColumn].every(
        (b) => b === undefined || typeof b === "boolean",
      ) &&
      (e.alt === undefined || typeof e.alt === "string") &&
      (e.mask === undefined || e.mask === "ellipse" || isPreset(e.mask)) &&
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
        (typeof e.link === "string" &&
          (jumpAction(e.link) !== undefined ||
            /^(#|https?:\/\/)/i.test(e.link)))) &&
      [
        "text",
        "audio",
        "video",
        "simulation",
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
        [
          "slide",
          "zoom",
          "fade",
          "rise",
          "drop",
          "wipe",
          "twirl",
          "iris",
          "turn",
        ].includes(e.animation)) &&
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
              validMarks(r) &&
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
      (e.kind !== "audio" ||
        /^data:audio\/(mpeg|mp4|wav|x-wav|ogg|webm);base64,/.test(e.value)) &&
      (e.kind !== "video" ||
        /^data:video\/(mp4|webm|ogg);base64,/.test(e.value)) &&
      (e.mediaName === undefined || typeof e.mediaName === "string") &&
      (e.kind === "simulation"
        ? /^data:image\/png;base64,/.test(e.value) &&
          typeof e.simulation?.source === "string" &&
          e.simulation.source.length <= 32000 &&
          Array.isArray(e.simulation.values) &&
          e.simulation.values.length <= 3 &&
          e.simulation.values.every(Number.isFinite)
        : e.simulation === undefined) &&
      [e.autoplay, e.repeat].every(
        (v) => v === undefined || typeof v === "boolean",
      ) &&
      (e.kind !== "image" ||
        /^data:image\/(png|jpg|jpeg|webp|gif|svg\+xml);base64,/.test(
          e.value,
        )) &&
      typeof e.font === "string" &&
      Object.hasOwn(fonts, e.font)
    );
  }
  const f = d?.footer;
  return (
    (f === undefined ||
      (f &&
        color(f.color) &&
        typeof f.text === "string" &&
        typeof f.date === "string" &&
        [f.total, f.number, f.omitFirst].every((b) => typeof b === "boolean") &&
        Number.isInteger(f.start) &&
        f.start >= 0 &&
        f.start <= 9999)) &&
    (d?.loop === undefined || typeof d.loop === "boolean") &&
    (d?.shows === undefined ||
      (Array.isArray(d.shows) &&
        d.shows.every(
          (show) =>
            typeof show?.name === "string" &&
            Array.isArray(show.pages) &&
            show.pages.every((id) => typeof id === "string") &&
            new Set(show.pages).size === show.pages.length,
        ))) &&
    d?.version === 1 &&
    (d.minutes === undefined || [5, 15, 30].includes(d.minutes)) &&
    (d.macros === undefined ||
      (typeof d.macros === "string" && d.macros.length <= 8000)) &&
    (d.references === undefined ||
      (Array.isArray(d.references) && d.references.every(reference))) &&
    (d.palette === undefined ||
      (Number.isInteger(d.palette) &&
        d.palette >= 0 &&
        d.palette < palettes.length)) &&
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
        (s.section === undefined || typeof s.section === "string") &&
        (s.timings === undefined ||
          (Array.isArray(s.timings) &&
            s.timings.every(
              (v) => Number.isFinite(v) && v >= 0 && v <= 3600,
            ))) &&
        (s.advanceSeconds === undefined ||
          (Number.isFinite(s.advanceSeconds) &&
            s.advanceSeconds >= 0 &&
            s.advanceSeconds <= 3600)) &&
        (s.transitionDuration === undefined ||
          (Number.isFinite(s.transitionDuration) &&
            s.transitionDuration >= 0.1 &&
            s.transitionDuration <= 10)) &&
        (s.questions === undefined ||
          (Array.isArray(s.questions) &&
            s.questions.every(
              (q) =>
                typeof q?.question === "string" &&
                typeof q.answer === "string" &&
                (q.appendix === undefined || typeof q.appendix === "string"),
            ))) &&
        (s.comments === undefined ||
          (Array.isArray(s.comments) &&
            s.comments.every(
              (thread) =>
                typeof thread?.id === "string" &&
                typeof thread.resolved === "boolean" &&
                Array.isArray(thread.messages) &&
                thread.messages.length > 0 &&
                thread.messages.every(
                  (m) =>
                    typeof m?.body === "string" &&
                    typeof m.author === "string" &&
                    Number.isFinite(m.time),
                ),
            ))) &&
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
function presentation(d: Deck, Pptx: typeof import("pptxgenjs").default) {
  const ppt = new Pptx();
  if (d.paper) {
    ppt.defineLayout({ name: "Poster", width: d.width / 96, height: 7.5 });
    ppt.layout = "Poster";
  } else ppt.layout = d.width === 1280 ? "LAYOUT_WIDE" : "LAYOUT_4x3";
  ppt.title = d.title;
  const names = new Set<string>();
  let sectionTitle: string | undefined;
  const hasSections = d.slides.some((s) => s.section);
  function addPage(index: number) {
    const section = d.slides[index].section;
    if (section || (index === 0 && hasSections)) {
      const base = section || "既定のセクション";
      sectionTitle = base;
      // PptxGenJS looks up sections by title, so repeated headings need distinct names.
      for (let n = 2; names.has(sectionTitle); n++)
        sectionTitle = base + " (" + n + ")";
      names.add(sectionTitle);
      ppt.addSection({ title: sectionTitle });
    }
    return ppt.addSlide({ sectionTitle });
  }
  return { ppt, addPage };
}
export async function powerPoint(d: Deck) {
  const { default: Pptx } = await import("pptxgenjs");
  const { ppt, addPage } = presentation(d, Pptx);
  await document.fonts.ready;
  const nodes = document.querySelectorAll<HTMLElement>(".print .paper");
  for (const [i, node] of Array.from(nodes).entries()) {
    const p = addPage(i);
    p.addImage({
      data: (await raster(node, 1.5)).toDataURL(),
      x: 0,
      y: 0,
      w: "100%",
      h: "100%",
    });
    p.addNotes(d.slides[i].notes);
  }
  await finishPptx(ppt, d, false);
}

export async function editablePptx(deck: Deck) {
  const d = composed(deck);
  const [{ default: Pptx }, { rowsOf, mode, seriesColors, tableCell }] =
    await Promise.all([import("pptxgenjs"), import("./Data")]);
  const { ppt, addPage } = presentation(d, Pptx);
  await document.fonts.ready;
  const nodes = document.querySelectorAll<HTMLElement>(".print .paper");
  for (const [i, s] of d.slides.entries()) {
    const p = addPage(i);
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
            Array.from({ length: w }, (_, j) => {
              const { bold, fill } = tableCell(t, i, j);
              return {
                text: r[j] ?? "",
                options: { bold, fill: { color: fill?.slice(1) ?? "FFFFFF" } },
              };
            }),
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
      if (t.kind === "audio" || t.kind === "video") {
        const type = t.value.split(";")[0].split("/")[1];
        const extn =
          type === "mpeg"
            ? "mp3"
            : type === "x-wav"
              ? "wav"
              : type === "mp4" && t.kind === "audio"
                ? "m4a"
                : type;
        p.addMedia({
          ...pos,
          type: t.kind,
          data: t.value,
          extn,
          objectName: t.mediaName || t.kind,
        });
        continue;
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
            : t.alt || t.kind,
      });
    }
  }
  await finishPptx(ppt, d, true);
}
async function finishPptx(
  ppt: import("pptxgenjs").default,
  d: Deck,
  editable: boolean,
) {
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
    writeShow(xml, s);
    if (!editable) {
      archive[path] = strToU8(new XMLSerializer().serializeToString(xml));
      continue;
    }
    const ids = Array.from(xml.getElementsByTagNameNS("*", "cNvPr"));
    ids.forEach((el, j) => el.setAttribute("id", String(j + 1)));
    const visible = s.items.filter((t) => !t.hidden);
    writeDiagram(xml, ids, visible);
    writeLinks(archive, d, i, ids, visible);
    for (const el of ids) {
      const match = el.getAttribute("name")?.match(/^LaminaText-(\d+)$/);
      if (!match) continue;
      const t = visible[+match[1]];
      const body = el.parentElement?.parentElement?.getElementsByTagNameNS(
        "*",
        "txBody",
      )[0];
      if (
        t &&
        body &&
        (t.runs || t.script || t.strike || t.highlight || t.spacing)
      )
        writeParagraphs(xml, body, t);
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
  writeCustomShows(archive, d);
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
