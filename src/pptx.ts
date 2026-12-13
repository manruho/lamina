import { jumpAction } from "./navigation";
import { isNode, route } from "./diagram";
import { fonts } from "./formatting";
import { validAxis } from "./axes";
import { restoreSource } from "./drawingText";
import Papa from "papaparse";
import { strFromU8, unzipSync } from "fflate";
import {
  blank,
  slide,
  item,
  uid,
  blue,
  ink,
  type Deck,
  type Item,
  type Run,
} from "./model";
import { valid } from "./files";
import { isPreset } from "./shapes";

export type ImportResult = { deck: Deck; warnings: string[][] };
type NodeRef = Element | undefined | null;
const children = (node: NodeRef, name?: string) =>
  Array.from(node?.children ?? []).filter((e) => !name || e.localName === name);
const child = (node: NodeRef, name: string) =>
  children(node, name)[0] as Element | undefined;
const all = (node: NodeRef, name: string) =>
  Array.from(node?.getElementsByTagNameNS("*", name) ?? []);
const first = (node: NodeRef, name: string) =>
  node?.getElementsByTagNameNS("*", name)[0];
const attr = (node: NodeRef, name: string) => node?.getAttribute(name) ?? "";
const num = (node: NodeRef, name: string, fallback = 0) => {
  const v = attr(node, name);
  return v && Number.isFinite(+v) ? +v : fallback;
};
const rel = (node: NodeRef, name = "id") =>
  Array.from(node?.attributes ?? []).find(
    (a) => a.localName === name && a.namespaceURI?.endsWith("/relationships"),
  )?.value ?? "";
const truth = (v: string) => ["1", "true", "on"].includes(v);
const simpleText = (node: NodeRef) =>
  children(node, "p")
    .map((p) =>
      children(p)
        .map((r) =>
          r.localName === "br" ? "\n" : (child(r, "t")?.textContent ?? ""),
        )
        .join(""),
    )
    .join("\n");
const hex = (value: string) =>
  /^[0-9a-f]{6}$/i.test(value) ? "#" + value.toLowerCase() : undefined;
type Theme = Record<string, string>;
function color(node: NodeRef, theme: Theme) {
  const c = children(node).find((e) =>
    ["srgbClr", "schemeClr", "sysClr"].includes(e.localName),
  );
  if (!c) return undefined;
  const v = attr(c, "val");
  const base =
    c.localName === "schemeClr" ? theme[v] : hex(attr(c, "lastClr") || v);
  if (!base || !hex(base.slice(1))) return;
  const mod = num(child(c, "lumMod"), "val", 100000) / 100000,
    off = num(child(c, "lumOff"), "val") / 100000;
  return (
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.max(
          0,
          Math.min(
            255,
            Math.round(parseInt(base.slice(i, i + 2), 16) * mod + 255 * off),
          ),
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
type Notice = (s: string) => void;
function packageReader(data: Uint8Array) {
  let size = 0,
    count = 0;
  const parts = unzipSync(data, {
    filter: (f) => {
      if (
        !/^ppt\/(slides|slideLayouts|slideMasters|notesSlides|theme|charts|media|_rels)\/|^ppt\/presentation\.xml$/.test(
          f.name,
        )
      )
        return false;
      if (
        !/\.(xml|rels|png|jpe?g|gif|webp|svg|mp3|wav|ogg|m4a|mp4|webm)$/i.test(
          f.name,
        )
      )
        return false;
      size += f.originalSize;
      if (
        size > 200 * 1024 * 1024 ||
        ++count > 10000 ||
        f.originalSize > 40 * 1024 * 1024
      )
        throw Error("size");
      return true;
    },
  });
  const cache = new Map<string, Element>();
  function xml(path: string) {
    if (!path || !parts[path]) return;
    if (!cache.has(path)) {
      const source = strFromU8(parts[path]);
      if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw Error("invalid");
      const doc = new DOMParser().parseFromString(source, "application/xml");
      if (doc.querySelector("parsererror")) throw Error("xml");
      cache.set(path, doc.documentElement);
    }
    return cache.get(path);
  }
  function relationships(path: string) {
    const dir = path.substring(0, path.lastIndexOf("/") + 1);
    const root = xml(dir + "_rels/" + path.slice(dir.length) + ".rels");
    const refs = new Map<string, string>();
    for (const r of children(root, "Relationship")) {
      const relative = attr(r, "Target");
      if (attr(r, "TargetMode") === "External") {
        if (
          attr(r, "Type").endsWith("/hyperlink") &&
          /^https?:\/\//i.test(relative) &&
          URL.canParse(relative)
        )
          refs.set(attr(r, "Id"), relative);
        continue;
      }
      if (!relative || /^[a-z]+:|^\/\//i.test(relative)) continue;
      const resolved = decodeURI(
        new URL(relative, "https://local.invalid/" + path).pathname.slice(1),
      );
      if (!Object.hasOwn(parts, resolved)) continue;
      refs.set(attr(r, "Id"), resolved);
      refs.set(attr(r, "Type").split("/").pop()!, resolved);
    }
    return (id: string) => refs.get(id) ?? "";
  }
  const images = new Map<string, string>();
  function asset(path: string, media?: "audio" | "video") {
    const bytes = parts[path];
    if (!!media !== /\.(mp3|wav|ogg|m4a|mp4|webm)$/i.test(path)) return;
    if (!bytes) return;
    const key = media ? media + ":" + path : path;
    if (!images.has(key)) {
      const type = path
        .split(".")
        .pop()!
        .toLowerCase()
        .replace(/^jpg$/, "jpeg")
        .replace(/^svg$/, "svg+xml");
      const mime = media
        ? new Map([
            ["mp3", "audio/mpeg"],
            ["wav", "audio/wav"],
            ["m4a", "audio/mp4"],
            ["mp4", media + "/mp4"],
            ["webm", media + "/webm"],
            ["ogg", media + "/ogg"],
          ]).get(type)
        : ["png", "jpeg", "gif", "webp", "svg+xml"].includes(type)
          ? "image/" + type
          : undefined;
      if (!mime) return;
      const chunks = [];
      for (let i = 0; i < bytes.length; i += 16384)
        chunks.push(String.fromCharCode(...bytes.subarray(i, i + 16384)));
      images.set(key, "data:" + mime + ";base64," + btoa(chunks.join("")));
    }
    return images.get(key);
  }
  return {
    xml,
    relationships,
    image: (path: string) => asset(path),
    media: (path: string, kind: "audio" | "video") => asset(path, kind),
  };
}
function values(root: NodeRef) {
  const result = new Map<number, string>();
  for (const pt of all(root, "pt")) {
    const index = num(pt, "idx", -1);
    if (index >= 0 && index < 1000)
      result.set(index, child(pt, "v")?.textContent ?? "");
  }
  return result;
}
function readChart(node: NodeRef, t: Item, notice: Notice) {
  const kinds = {
    lineChart: "line",
    barChart: "bar",
    areaChart: "area",
    pieChart: "pie",
    scatterChart: "scatter",
  } as const;
  const charts = children(first(node, "plotArea")).filter((c) =>
    c.localName.endsWith("Chart"),
  );
  const chart = charts[0];
  if (!chart || !Object.hasOwn(kinds, chart.localName)) return false;
  if (
    charts.length > 1 ||
    attr(child(chart, "barDir"), "val") === "bar" ||
    attr(child(chart, "grouping"), "val").includes("tacked")
  )
    notice("グラフの種類・配置");
  if (
    all(chart, "ptCount").some((c) => num(c, "val") > 999) ||
    all(chart, "pt").some((pt) => num(pt, "idx") >= 999)
  ) {
    notice("グラフの点数が上限を超過");
    return false;
  }
  const series = children(chart, "ser").map((s, i) => ({
    name: first(child(s, "tx"), "v")?.textContent || "系列 " + (i + 1),
    x: values(child(s, "cat") ?? child(s, "xVal")),
    y: values(child(s, "val") ?? child(s, "yVal")),
  }));
  if (!series.length || series.length > 49) return false;
  const total = 1 + series.reduce((max, s) => Math.max(max, ...s.y.keys()), -1);
  if (!total) return false;
  t.chartType = kinds[chart.localName as keyof typeof kinds];
  const axes = children(first(node, "plotArea")).filter((v) =>
    ["valAx", "catAx", "dateAx"].includes(v.localName),
  );
  function readAxis(positions: string[]) {
    const a =
      t.chartType === "scatter"
        ? axes.find((v) => positions.includes(attr(child(v, "axPos"), "val")))
        : axes.find((v) =>
            positions[0] === "b"
              ? v.localName !== "valAx"
              : v.localName === "valAx",
          );

    if (!a) return;
    const range = child(a, "scaling");
    const title = all(child(a, "title"), "t")
      .map((v) => v.textContent)
      .join("");
    const limit = (key: string) =>
      child(range, key) ? num(child(range, key), "val") : undefined;
    const axis = {
      title: title || undefined,
      min: limit("min"),
      max: limit("max"),
      log: !!child(range, "logBase"),
    };
    if (!validAxis(axis)) {
      notice("グラフの軸範囲");
      return;
    }
    if (
      axis.title ||
      axis.log ||
      axis.min !== undefined ||
      axis.max !== undefined
    )
      return axis;
  }
  t.xAxis = readAxis(["b", "t"]);
  t.yAxis = readAxis(["l", "r"]);
  const data = [["", ...series.map((s) => s.name)]];
  if (t.chartType === "scatter") {
    const indices = new Map<string, string[]>();
    for (const [i, s] of series.entries()) {
      const occurrences = new Map<string, number>();
      for (const [k, y] of s.y) {
        const x = s.x.get(k);
        if (!x?.trim() || !Number.isFinite(+x)) continue;
        const n = occurrences.get(x) ?? 0;
        occurrences.set(x, n + 1);
        const key = x + ":" + n;
        const row = indices.get(key) ?? [x, ...series.map(() => "")];
        row[i + 1] = y;
        indices.set(key, row);
      }
    }
    if (!indices.size || indices.size > 999) return false;
    data.push(...indices.values());
  } else
    for (let i = 0; i < total; i++)
      data.push([
        series[0].x.get(i) ?? String(i + 1),
        ...series.map((s) => s.y.get(i) ?? ""),
      ]);
  t.kind = "chart";
  t.value = Papa.unparse(data, { newline: "\n" });
  t.color = color(first(first(chart, "ser"), "solidFill"), {}) ?? blue;
  return true;
}
type Transform = {
  sx: number;
  sy: number;
  dx: number;
  dy: number;
  angle: number;
};
function geometry(el: Element, tr: Transform) {
  const off = child(el, "off"),
    ext = child(el, "ext");
  const p = item(
    "rect",
    tr.dx + tr.sx * num(off, "x"),
    tr.dy + tr.sy * num(off, "y"),
    tr.sx * num(ext, "cx"),
    tr.sy * num(ext, "cy"),
  );
  p.angle = num(el, "rot") / 60000 + tr.angle;
  p.flipX = truth(attr(el, "flipH"));
  p.flipY = truth(attr(el, "flipV"));
  return p;
}
function readText(
  body: Element,
  base: Item,
  inherited: NodeRef,
  defaults: NodeRef,
  theme: Theme,
  unit: number,
  notice: Notice,
) {
  const text = {
    ...base,
    id: uid(),
    kind: "text" as const,
    flipX: false,
    flipY: false,
  };
  const props = child(body, "bodyPr");
  const left = num(props, "lIns", 91440) * unit,
    top = num(props, "tIns", 45720) * unit;
  text.x += left;
  text.y += top;
  text.w = Math.max(1, text.w - left - num(props, "rIns", 91440) * unit);
  text.h = Math.max(1, text.h - top - num(props, "bIns", 45720) * unit);
  const runs: Run[] = [];
  let value = "";
  for (const [i, p] of children(body, "p").entries()) {
    if (i) value += "\n";
    const pp = child(p, "pPr");
    const level = "lvl" + (num(pp, "lvl") + 1) + "pPr";
    const paras = [
      pp,
      child(child(body, "lstStyle"), level),
      child(first(inherited, "lstStyle"), level),
      child(defaults, level),
    ];
    const align = paras.map((v) => attr(v, "algn")).find(Boolean);
    if (!i)
      text.align =
        align === "ctr" ? "center" : align === "r" ? "right" : "left";
    if (child(pp, "buChar"))
      value += (attr(child(pp, "buChar"), "char") || "•") + " ";
    else if (child(pp, "buAutoNum")) value += i + 1 + ". ";
    for (const r of children(p)) {
      if (r.localName === "br") {
        value += "\n";
        continue;
      }
      const str = child(r, "t")?.textContent;
      if (!str) continue;
      const rp = [child(r, "rPr"), ...paras.map((v) => child(v, "defRPr"))];
      const get = (name: string) =>
        rp.map((v) => attr(v, name)).find(Boolean) ?? "";
      const face =
        rp.map((v) => attr(child(v, "latin"), "typeface")).find(Boolean) ?? "";
      const run: Run = {
        start: value.length,
        end: value.length + str.length,
        size: Math.min(
          700,
          Math.max(1, (Number(get("sz")) || 1800) * 127 * unit),
        ),
        color:
          rp.map((v) => color(child(v, "solidFill"), theme)).find(Boolean) ??
          theme.tx1 ??
          ink,
        bold: truth(get("b")),
        italic: truth(get("i")),
        strike: ["sngStrike", "dblStrike"].includes(get("strike")),
        script:
          Number(get("baseline")) > 0
            ? "super"
            : Number(get("baseline")) < 0
              ? "sub"
              : "normal",
        highlight: color(child(rp[0], "highlight"), theme),
        underline: !!get("u") && get("u") !== "none",
      };
      if (!runs.length) {
        text.font = Object.hasOwn(fonts, face)
          ? face
          : /Mincho|Times|明朝/i.test(face)
            ? "serif"
            : /Courier|Mono|Consolas/i.test(face)
              ? "monospace"
              : "sans-serif";
        text.size = run.size;
        text.bold = run.bold;
        text.color = run.color;
        text.italic = run.italic;
        text.underline = run.underline;
        text.strike = run.strike;
        text.script = run.script;
        text.highlight = run.highlight;
        text.spacing = Math.max(
          -5,
          Math.min(50, (Number(get("spc")) || 0) * 127 * unit),
        );
        const spacing = child(pp, "lnSpc");
        text.lineHeight =
          (num(child(spacing, "spcPts"), "val") * 127 * unit) / text.size ||
          num(child(spacing, "spcPct"), "val", 120000) / 100000;
      }
      runs.push(run);
      value += str;
    }
  }
  text.value = value;
  text.inlineTex = false;
  if (
    runs.some(
      (r) =>
        r.size !== text.size ||
        r.bold !== text.bold ||
        r.color !== text.color ||
        r.italic !== text.italic ||
        r.script !== text.script ||
        r.strike !== text.strike ||
        r.highlight !== text.highlight ||
        r.underline !== text.underline,
    )
  )
    text.runs = runs;
  const anchor = attr(props, "anchor");
  const height =
    text.size * (text.lineHeight ?? 1.2) * value.split("\n").length;
  if (anchor === "ctr" || anchor === "b")
    text.y += Math.max(0, text.h - height) * (anchor === "ctr" ? 0.5 : 1);
  if (first(body, "oMath")) notice("Office 数式");
  if (first(body, "hlinkClick")) notice("リンク");
  if (attr(props, "vert") && attr(props, "vert") !== "horz") notice("縦書き");
  return text;
}
export async function readPptx(file: File): Promise<ImportResult> {
  if (file.size > 100 * 1024 * 1024) throw Error("size");
  const { xml, relationships, image, media } = packageReader(
    new Uint8Array(await file.arrayBuffer()),
  );
  const root = "ppt/presentation.xml",
    pres = xml(root),
    refs = relationships(root);
  const size = child(pres, "sldSz");
  const width = num(size, "cx", 12192000),
    height = num(size, "cy", 6858000);
  if (width <= 0 || height <= 0) throw Error("size");
  const deck = blank();
  deck.title = file.name.replace(/\.pptx$/i, "");
  deck.width = width / height < 1.55 ? 960 : 1280;
  deck.slides = [];
  const scale = Math.min(deck.width / width, 720 / height);
  const transform = {
    sx: scale,
    sy: scale,
    dx: (deck.width - width * scale) / 2,
    dy: (720 - height * scale) / 2,
    angle: 0,
  };
  const warnings: string[][] = [];
  let objectCount = 0,
    assetSize = 0;
  const ids = children(child(pres, "sldIdLst"), "sldId");
  if (ids.length > 400) throw Error("size");
  const pageIds = new Map(ids.map((id) => [refs(rel(id)), uid()]));
  const sections = new Map<string, string>();
  for (const section of children(first(pres, "sectionLst"), "section")) {
    const start = child(child(section, "sldIdLst"), "sldId");
    if (start) sections.set(attr(start, "id"), attr(section, "name"));
  }
  const custom = children(child(pres, "custShowLst"), "custShow");
  if (custom.length)
    deck.shows = custom.map((show) => ({
      name: attr(show, "name"),
      pages: [
        ...new Set(
          children(child(show, "sldLst"), "sld").flatMap(
            (s) => pageIds.get(refs(rel(s))) ?? [],
          ),
        ),
      ],
    }));
  for (const [i, id] of ids.entries()) {
    const path = refs(rel(id)),
      page = xml(path);
    if (!page) throw Error("slide");
    const s = slide(),
      issues = new Set<string>(),
      notice = (v: string) => {
        issues.add(v);
      };
    s.id = pageIds.get(path)!;
    s.section = sections.get(attr(id, "id"));
    const links = relationships(path);
    const layoutPath = links("slideLayout"),
      layout = xml(layoutPath);
    const layoutRefs = relationships(layoutPath);
    const masterPath = layoutRefs("slideMaster"),
      master = xml(masterPath);
    const masterRefs = relationships(masterPath);
    const scheme = first(xml(masterRefs("theme")), "clrScheme");
    const theme: Theme = Object.create(null);
    for (const entry of children(scheme))
      theme[entry.localName] = color(entry, theme) ?? ink;
    for (const [name, k] of Object.entries({
      bg1: "lt1",
      bg2: "lt2",
      tx1: "dk1",
      tx2: "dk2",
    }))
      theme[name] = theme[attr(first(master, "clrMap"), name) || k];
    const notes = xml(links("notesSlide"));
    s.notes = all(notes, "sp")
      .filter((a) => attr(first(a, "ph"), "type") === "body")
      .map((a) => simpleText(child(a, "txBody")))
      .join("\n");
    if (first(page, "timing")) notice("アニメーション");
    if (["0", "false"].includes(attr(page, "show"))) s.skip = true;
    if (transform.dx > 1 || transform.dy > 1) notice("縦横比を調整");
    const transition = child(page, "transition");
    if (transition) {
      const dir = attr(child(transition, "push"), "dir");
      const effects: Record<string, string> = {
        fade: "フェード",
        wipe: "ワイプ",
        zoom: "ズーム",
        circle: "円形",
        wheel: "回転",
        split: "反転",
        push: dir === "u" ? "浮き上がる" : dir === "d" ? "落下" : "スライド",
      };
      const name = transition.firstElementChild?.localName;
      s.transition = name ? (effects[name] ?? "スライド") : "なし";
      s.advanceSeconds = Math.min(
        3600,
        Math.max(0, num(transition, "advTm") / 1000),
      );
      const speed = attr(transition, "spd");
      s.transitionDuration =
        speed === "slow" ? 1.5 : speed === "med" ? 0.8 : 0.45;
    }
    const sources: [NodeRef, typeof links][] = [
      [master, masterRefs],
      [layout, layoutRefs],
      [page, links],
    ];
    for (const [source, lookup] of [...sources].reverse()) {
      const bg = first(source, "bg");
      if (!bg) continue;
      const blip = first(bg, "blip");
      if (blip) {
        const value = image(lookup(rel(blip, "embed")));
        if (value) {
          s.items.push({
            ...item(
              "image",
              transform.dx,
              transform.dy,
              width * scale,
              height * scale,
              value,
            ),
            locked: true,
          });
          assetSize += value.length;
        } else notice("背景画像");
      } else
        s.bg =
          color(first(bg, "solidFill") ?? child(bg, "bgRef"), theme) ??
          "#ffffff";
      if (first(bg, "gradFill")) notice("背景のグラデーション");
      break;
    }
    const shapeRefs = new Map<string, Item>();
    const connections: [Item, string, string][] = [];
    function walk(
      tree: NodeRef,
      lookup: typeof links,
      tr: Transform,
      back: boolean,
      group?: string,
      depth = 0,
    ) {
      if (depth > 20) throw Error("size");
      for (const el of children(tree)) {
        const kind = el.localName;
        if (["nvGrpSpPr", "grpSpPr", "extLst"].includes(kind)) continue;
        if (++objectCount > 15000 || assetSize > 160 * 1024 * 1024)
          throw Error("size");
        const ph = kind === "grpSp" ? undefined : first(el, "ph");
        if (ph && back) continue;
        const type = attr(ph, "type");
        const placeholder = ph
          ? all(layout, "sp").find((v) => {
              const p = first(v, "ph");
              return p && (attr(p, "idx") || "0") === (attr(ph, "idx") || "0");
            })
          : undefined;
        const role = type || attr(first(placeholder, "ph"), "type");
        const inherited = ph
          ? all(master, "sp").find(
              (v) =>
                attr(first(v, "ph"), "type") ===
                (role === "ctrTitle" ? "title" : role || "body"),
            )
          : undefined;
        const sp = child(el, kind === "grpSp" ? "grpSpPr" : "spPr");
        const xf =
          child(sp, "xfrm") ??
          child(el, "xfrm") ??
          first(placeholder, "xfrm") ??
          first(inherited, "xfrm");
        if (!xf) {
          notice("配置情報のない要素");
          continue;
        }
        const t = geometry(xf, tr);
        const click = child(first(el, "cNvPr"), "hlinkClick");
        const target = lookup(rel(click));
        const action = attr(click, "action");
        if (jumpAction(action)) t.link = action;
        else if (pageIds.has(target)) t.link = "#" + pageIds.get(target);
        else if (/^https?:\/\//i.test(target)) t.link = target;
        else if (click && attr(click, "action") !== "ppaction://media")
          notice("リンク");
        if (!back) shapeRefs.set(attr(first(el, "cNvPr"), "id"), t);
        if (back) t.locked = true;
        if (group) t.group = group;
        if (kind === "grpSp") {
          const origin = child(xf, "chOff"),
            ext = child(xf, "chExt");
          const sx = num(ext, "cx") ? t.w / num(ext, "cx") : tr.sx,
            sy = num(ext, "cy") ? t.h / num(ext, "cy") : tr.sy;
          if (t.angle || t.flipX || t.flipY) notice("グループの回転・反転");
          walk(
            el,
            lookup,
            {
              sx,
              sy,
              dx: t.x - sx * num(origin, "x"),
              dy: t.y - sy * num(origin, "y"),
              angle: 0,
            },
            back,
            group ?? uid(),
            depth + 1,
          );
          continue;
        }
        if (kind === "pic") {
          const av = first(el, "videoFile") ?? first(el, "audioFile");
          if (av) {
            const src = media(
              lookup(rel(av, "link")) ||
                lookup(rel(first(el, "media"), "embed")),
              av.localName === "audioFile" ? "audio" : "video",
            );
            if (src && !src.startsWith("data:image/")) {
              t.kind = src.startsWith("data:audio") ? "audio" : "video";
              t.value = src;
              t.mediaName = attr(first(el, "cNvPr"), "name");
              assetSize += src.length;
              s.items.push(t);
              continue;
            }
            notice("動画・音声");
          }
          const blip = first(el, "blip");
          const src =
            image(lookup(rel(first(el, "svgBlip"), "embed"))) ||
            image(lookup(rel(blip, "embed")));
          if (!src) {
            notice("画像・外部参照");
            continue;
          }

          if (first(el, "srcRect")?.attributes.length) notice("画像の切り抜き");
          const alt = attr(first(el, "cNvPr"), "descr");
          const inline = alt.match(
            /^Lamina:Inline:([\d.]+):(#[0-9a-f]{6}):([\s\S]+)$/i,
          );
          const math = alt.match(
            /^Lamina:TeX:([\d.]+):(#[0-9a-f]{6}):([\s\S]+)$/i,
          );
          if (alt.startsWith("Lamina:v2:")) {
            try {
              const macros = restoreSource(t, alt, scale * 9525, deck.macros);
              if (macros) deck.macros = macros;
              if (t.kind === "chart") {
                const rows = Papa.parse<string[]>(t.value, {
                  delimiter: ",",
                }).data;
                if (rows.length > 1000 || rows.some((r) => r.length > 50))
                  throw Error("chart size");
              }
            } catch {
              t.kind = "image";
              t.value = src;
              assetSize += src.length;
              notice("埋め込みデータ");
            }
          } else if (inline) {
            t.kind = "text";
            t.value = decodeURIComponent(inline[3]);
            t.size = Number(inline[1]) * scale * 9525;
            t.color = inline[2];
          } else if (math) {
            t.kind = "math";
            t.value = math[3];
            t.size = Number(math[1]) * scale * 9525;
            t.color = math[2];
          } else {
            t.kind = "image";
            if (alt && alt !== "image") t.alt = alt;
            t.value = src;
            assetSize += src.length;
          }
          s.items.push(t);
          continue;
        }
        if (kind === "graphicFrame") {
          const table = first(el, "tbl");
          if (table) {
            const rows = children(table, "tr").map((row) =>
              children(row, "tc").map((c) => simpleText(child(c, "txBody"))),
            );
            if (
              !rows.length ||
              rows.length > 1000 ||
              rows.some((row) => row.length > 50)
            ) {
              notice("表サイズ");
              continue;
            }
            t.kind = "table";
            t.size = num(first(table, "rPr"), "sz", 1800) * 127 * scale;
            t.value = Papa.unparse(rows, { newline: "\n" });
            if (
              all(table, "tc").some(
                (c) => attr(c, "gridSpan") || attr(c, "rowSpan"),
              )
            )
              notice("セル結合");
            s.items.push(t);
          } else if (readChart(xml(lookup(rel(first(el, "chart")))), t, notice))
            s.items.push(t);
          else notice("グラフ・SmartArt・埋め込み要素");
          continue;
        }
        if (kind !== "sp" && kind !== "cxnSp") {
          notice("未対応の要素");
          continue;
        }
        const geom = attr(child(sp, "prstGeom"), "prst");
        const ln = child(sp, "ln");
        const fill = child(sp, "solidFill"),
          style = child(el, "style");
        const strokeColor =
          num(first(ln, "alpha"), "val", 100000) === 0
            ? undefined
            : color(child(ln, "solidFill") ?? child(style, "lnRef"), theme);
        if (
          kind === "cxnSp" ||
          geom === "line" ||
          geom === "straightConnector1"
        ) {
          const head = attr(child(ln, "headEnd"), "type"),
            tail = attr(child(ln, "tailEnd"), "type");
          t.both = !!head && head !== "none" && !!tail && tail !== "none";
          const reversed = !t.both && head && head !== "none";
          const dash = attr(child(ln, "prstDash"), "val");
          t.dashed = !!dash && dash !== "solid";
          const start = attr(first(el, "stCxn"), "id"),
            end = attr(first(el, "endCxn"), "id");
          if (!back && start && end)
            connections.push([
              t,
              reversed ? end : start,
              reversed ? start : end,
            ]);
          t.kind = reversed || (tail && tail !== "none") ? "arrow" : "line";
          const w = Math.hypot(t.w, t.h);
          t.angle +=
            (Math.atan2(t.h * (t.flipY ? -1 : 1), t.w * (t.flipX ? -1 : 1)) *
              180) /
              Math.PI +
            (reversed ? 180 : 0);
          t.color = strokeColor || ink;
          t.x += (t.w - w) / 2;
          t.y += (t.h - 24) / 2;
          t.w = w;
          t.h = 24;
          t.stroke = num(ln, "w", 25400) * scale;
          if (geom.includes("Connector") && geom !== "straightConnector1")
            notice("コネクタの経路");
          s.items.push(t);
          continue;
        }
        const body = child(el, "txBody");
        const background = child(sp, "noFill")
          ? undefined
          : color(fill ?? child(style, "fillRef"), theme);
        if (first(sp, "gradFill") || first(sp, "pattFill"))
          notice("塗りつぶし");
        if (first(sp, "custGeom")) notice("フリーフォーム");
        if (
          geom &&
          !["ellipse", "rect", "roundRect"].includes(geom) &&
          !isPreset(geom)
        )
          notice("図形の近似");
        if (
          attr(first(el, "cNvPr"), "name").startsWith("LaminaDiagram-") ||
          background ||
          (strokeColor && !child(ln, "noFill")) ||
          (!body && geom)
        ) {
          t.kind = geom === "ellipse" ? "ellipse" : "rect";
          if (isPreset(geom)) t.preset = geom;
          if (geom === "roundRect") t.radius = Math.min(t.w, t.h) * 0.16;
          t.color = background ?? s.bg;
          const alpha = num(first(fill, "alpha"), "val", 100000);
          t.noFill = !background || alpha === 0;
          t.fillOpacity = t.noFill
            ? 1
            : Math.max(0, Math.min(1, alpha / 100000));
          if (strokeColor && !child(ln, "noFill")) {
            t.stroke = num(ln, "w", 12700) * scale;
            t.borderColor = strokeColor;
          }
          t.shadow = !!first(sp, "outerShdw");
          s.items.push(t);
        }
        if (body) {
          const def = first(
            master,
            /title/i.test(role)
              ? "titleStyle"
              : role === "body" || role === "obj"
                ? "bodyStyle"
                : "otherStyle",
          );
          const text = readText(
            body,
            t,
            placeholder,
            def,
            theme,
            scale,
            notice,
          );
          if (text.value.trim()) {
            if (s.items.at(-1) === t) {
              const anchor = attr(child(body, "bodyPr"), "anchor");
              t.valign =
                anchor === "ctr" ? "middle" : anchor === "b" ? "bottom" : "top";
              const textAlpha =
                num(first(first(body, "rPr"), "alpha"), "val", 100000) / 100000;
              if (
                textAlpha > 0 &&
                textAlpha <= 1 &&
                (t.noFill || textAlpha + 0.005 >= (t.fillOpacity ?? 1))
              ) {
                t.opacity = textAlpha;
                t.fillOpacity = t.noFill
                  ? 1
                  : Math.min(1, (t.fillOpacity ?? 1) / textAlpha);
              }
              t.labelColor = text.color;
              const {
                value,
                size,
                font,
                bold,
                italic,
                underline,
                script,
                strike,
                highlight,
                spacing,
                lineHeight,
                align,
                runs,
                inlineTex,
              } = text;
              Object.assign(t, {
                value,
                size,
                font,
                bold,
                italic,
                underline,
                script,
                strike,
                highlight,
                spacing,
                lineHeight,
                align,
                runs,
                inlineTex,
              });
              continue;
            }
            text.opacity = 1;
            s.items.push(text);
          }
        }
      }
    }
    for (const [src, lookup] of sources) {
      if (
        src === master &&
        (attr(page, "showMasterSp") === "0" ||
          attr(layout, "showMasterSp") === "0")
      )
        continue;
      walk(first(src, "spTree"), lookup, transform, src !== page);
    }
    const validNodes = new Set(s.items.filter(isNode));
    for (const [line, a, b] of connections) {
      const start = shapeRefs.get(a),
        end = shapeRefs.get(b);
      if (
        start &&
        end &&
        start !== end &&
        validNodes.has(start) &&
        validNodes.has(end)
      ) {
        line.from = start.id;
        line.to = end.id;
      }
    }
    s.items = route(s.items);
    deck.slides.push(s);
    warnings.push([...issues]);
    if (i % 5 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  if (assetSize > 160 * 1024 * 1024) throw Error("size");
  if (!valid(deck)) throw Error("invalid");
  return { deck, warnings };
}
