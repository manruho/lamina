import { hasText, route } from "./diagram";
import { item, type Deck, type Item, type Slide, uid } from "./model";
import { patchItem } from "./runs";
import { typeset } from "./Formula";
import { cloneSet } from "./geometry";

export function field(t: Item, d: Deck, i: number) {
  if (!hasText(t) || !t.value.includes("{{")) return t;
  let out = t;
  for (const m of [...t.value.matchAll(/{{(page|pages|title)}}/g)].reverse()) {
    const text =
      m[1] === "title"
        ? d.title
        : String(m[1] === "page" ? i + 1 : d.slides.length);
    out = patchItem(out, {
      value:
        out.value.slice(0, m.index) +
        text +
        out.value.slice(m.index! + m[0].length),
    });
  }
  return out;
}
export function background(d: Deck, i: number) {
  const master = d.masters?.find((m) => m.id === d.slides[i].masterId);
  const layers: Item[] =
    master?.items.map((t) => ({
      ...field(t, d, i),
      animation: undefined,
      followUps: undefined,
    })) ?? [];
  const f = d.footer;
  if (!f || (i === 0 && f.omitFirst)) return layers;
  const page = f.number
    ? String(i + f.start) +
      (f.total ? " / " + (d.slides.length - 1 + f.start) : "")
    : "";
  const fields = [f.date, f.text, page];
  const edge = 180;
  fields.forEach((text, j) => {
    if (!text) return;
    const left = [32, edge + 32, d.width - edge - 32][j];
    const width = j === 1 ? d.width - 2 * (edge + 32) : edge;
    layers.push({
      ...item("text", left, 674, width, 36, text, 18, f.color),
      id: "footer-" + d.slides[i].id + "-" + j,
      align: (["left", "center", "right"] as const)[j],
      locked: true,
      inlineTex: false,
    });
  });
  return layers;
}
export function compose(d: Deck, i: number) {
  const s = d.slides[i];
  return s.masterId || d.footer
    ? { ...s, items: [...background(d, i), ...s.items] }
    : s;
}
export function composed(d: Deck) {
  return d.footer || d.masters?.length
    ? { ...d, slides: d.slides.map((_, i) => compose(d, i)) }
    : d;
}
export function selectedShows(d: Deck, slides: Slide[]) {
  const kept = new Set(slides.map((s) => s.id));
  return d.shows
    ?.map((show) => ({
      ...show,
      pages: show.pages.filter((id) => kept.has(id)),
    }))
    .filter((show) => show.pages.length);
}
export function subset(d: Deck, slides: Slide[]) {
  const ids = new Set(slides.map((s) => s.masterId));
  return {
    ...d,
    id: uid(),
    references: undefined,
    shows: selectedShows(d, slides),
    slides,
    masters: d.masters?.filter((m) => ids.has(m.id)),
    defaultMaster: ids.has(d.defaultMaster) ? d.defaultMaster : undefined,
  };
}
export function resizePage(v: Slide, r: number) {
  return {
    ...v,
    items: route(
      v.items.map((t) => ({
        ...t,
        w: t.w * r,
        x: t.x * r,
        size: t.size * r,
        runs: t.runs?.map((run) => ({ ...run, size: run.size * r })),
      })),
    ),
  };
}
function mergeMacros(current = "", incoming = "") {
  if (
    !incoming ||
    current === incoming ||
    ("\n" + current + "\n").includes("\n" + incoming + "\n")
  )
    return current || undefined;
  const source = [current, incoming].filter(Boolean).join("\n");
  if (source.length > 8000)
    throw Error("共有マクロが8,000文字を超えるため、ページを挿入できません。");
  try {
    typeset("", true, true, source);
  } catch {
    throw Error(
      "ページを挿入できません。共有マクロの重複や定義を確認してください。",
    );
  }
  return source;
}
export function insertPages(d: Deck, n: number, data: Deck): Deck {
  const factor = Math.min(1, d.width / data.width);
  const newIds = new Map(data.slides.map((s) => [s.id, uid()]));
  const targets = new Map(
    data.slides.flatMap((s) => s.items.map((t) => [t.id, uid()] as const)),
  );
  function scale(v: Slide) {
    return {
      ...v,
      id: newIds.get(v.id) ?? uid(),
      questions: v.questions?.map((q) => ({
        ...q,
        appendix: q.appendix
          ? (newIds.get(q.appendix) ?? q.appendix)
          : undefined,
      })),
      items: cloneSet(v.items, targets).map((t) => ({
        ...t,
        link:
          t.link?.startsWith("#") && newIds.has(t.link.slice(1))
            ? "#" + newIds.get(t.link.slice(1))
            : t.link,
        x: t.x * factor + (d.width - data.width * factor) / 2,
        y: t.y * factor + 360 * (1 - factor),
        w: t.w * factor,
        h: t.h * factor,
        size: t.size * factor,
        runs: t.runs?.map((r) => ({ ...r, size: r.size * factor })),
      })),
    };
  }
  const masters = [...(d.masters ?? [])];
  const mapping = new Map<string, string>();
  for (const m of data.masters ?? []) {
    if (!data.slides.some((s) => s.masterId === m.id)) continue;
    // Keep the source identity across separate pastes. Compare scaled content
    // too, so edits made in either document are never silently discarded.
    const candidate = { ...scale(m), origin: m.id };
    const signature = (v: Slide) => {
      const groups = new Map<string, number>();
      const index = new Map(v.items.map((t, i) => [t.id, i]));
      return JSON.stringify([
        v.name,
        v.items.map(({ id, group, ...item }) => {
          if (group && !groups.has(group)) groups.set(group, groups.size);
          return {
            ...item,
            from: item.from && index.get(item.from),
            to: item.to && index.get(item.to),
            group: group ? groups.get(group) : undefined,
          };
        }),
      ]);
    };
    const sig = signature(candidate);
    const same = masters.find(
      (v) => (v.id === m.id || v.origin === m.id) && signature(v) === sig,
    );
    const target = same ?? candidate;
    if (!same) masters.push(target);
    mapping.set(m.id, target.id);
  }
  const slides = d.slides.slice();
  slides.splice(
    n + 1,
    0,
    ...data.slides.map((v) => ({
      ...scale(v),
      masterId: v.masterId ? mapping.get(v.masterId) : undefined,
    })),
  );
  const shows = data.shows
    ?.map((show) => ({
      ...show,
      pages: show.pages.flatMap((id) => newIds.get(id) ?? []),
    }))
    .filter((show) => show.pages.length);
  return {
    ...d,
    masters,
    slides,
    macros: mergeMacros(d.macros, data.macros),
    shows: shows?.length ? [...(d.shows ?? []), ...shows] : d.shows,
  };
}
