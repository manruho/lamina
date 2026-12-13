import {
  item,
  slide,
  type Deck,
  type Slide,
  type Reference,
  type Item,
} from "./model";
import { rotated } from "./geometry";
import { patchItem } from "./runs";

export function normalizeDoi(value: string) {
  return value
    .trim()
    .replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "");
}
export function referenceKey(ref: Reference) {
  return (
    ref.doi || JSON.stringify([ref.title, ref.year, ref.authors])
  ).toLowerCase();
}
export function uniqueReferences(refs: Reference[]) {
  const unique = new Map<string, Reference>();
  for (const ref of refs) {
    const key = referenceKey(ref);
    if (!unique.has(key)) unique.set(key, ref);
  }
  return [...unique.values()];
}
export function cited(deck: Deck, visibleOnly: boolean) {
  const refs: Reference[] = [];
  const activeMasters = new Set(
    deck.slides.filter((page) => !page.skip).map((page) => page.masterId),
  );
  for (const page of [
    ...deck.slides,
    ...(deck.masters ?? []).filter(
      (master) => !visibleOnly || activeMasters.has(master.id),
    ),
  ]) {
    if (visibleOnly && page.skip) continue;
    for (const t of page.items) {
      if (t.citation && (!visibleOnly || !t.hidden)) refs.push(t.citation);
    }
  }
  return uniqueReferences(refs);
}
function link(ref: Reference) {
  return ref.doi ? "https://doi.org/" + ref.doi : undefined;
}
function citationText(ref: Reference) {
  const names = ref.authors.split(/,\s+/);
  const byline = names.length > 2 ? names[0] + " et al." : ref.authors;
  return [
    byline || ref.title,
    ref.year && "(" + ref.year + ")",
    ref.journal,
    ref.doi && "doi:" + ref.doi,
  ]
    .filter(Boolean)
    .join("  ");
}
function isBackdrop(t: Item, width: number) {
  return t.kind === "wave" || t.w * t.h >= width * 720 * 0.85;
}
export function updateReference(
  deck: Deck,
  before: Reference,
  next: Reference,
) {
  // Measure all changes before placing any of them. A growing citation's
  // original box is free space, including when it belongs to a master.
  const growing = new Map<Item, number>();
  const revise = (page: Slide) => ({
    ...page,
    items: page.items.map((t) => {
      if (!t.citation || referenceKey(t.citation) !== referenceKey(before))
        return t;
      const revised = patchItem(t, {
        citation: next,
        value:
          t.value === citationText(t.citation) ? citationText(next) : t.value,
        link: t.link === link(t.citation) ? link(next) : t.link,
      });
      if (t.value !== revised.value) {
        fitText(revised, Math.max(160, t.h));
        revised.h = Math.max(t.h, revised.h);
        if (revised.h > t.h) growing.set(revised, t.y + t.h);
      }
      return revised;
    }),
  });
  const slides = deck.slides.map(revise);
  const masters = deck.masters?.map(revise);
  function place(page: Slide, shared: Item[]) {
    const pending = page.items.filter((t) => growing.has(t));
    if (!pending.length) return;
    const fixed = shared.filter((t) => !growing.has(t));
    // Pack visible footnotes first, then reserve any remaining space for hidden ones.
    const multiple = pending.filter((t) => !t.hidden).length > 1;
    pending.sort(
      (a, b) =>
        Number(!!a.hidden) - Number(!!b.hidden) ||
        growing.get(b)! - growing.get(a)!,
    );
    for (const t of pending) {
      const layer = page.items.indexOf(t);
      const obstacles = page.items.filter(
        (v, i) => !growing.has(v) && (i > layer || !isBackdrop(v, deck.width)),
      );
      const bottom = multiple && !t.hidden ? 696 : growing.get(t)!;
      t.y = citationPosition(t, [...fixed, ...obstacles], bottom);
      fixed.push({ ...t, hidden: false });
    }
    for (const t of pending) growing.delete(t);
  }
  for (const master of masters ?? []) {
    if (!master.items.some((t) => growing.has(t))) continue;
    const foreground = slides
      .filter((s) => s.masterId === master.id)
      .flatMap((s) => s.items);
    place(master, foreground);
  }
  for (const page of slides) {
    const master = masters?.find((m) => m.id === page.masterId);
    place(page, master?.items.filter((t) => !isBackdrop(t, deck.width)) ?? []);
  }
  return { ...deck, slides, masters };
}

// Measure at the slide's native scale, independent of editor zoom and window width.
function fitText(t: Item, limit: number) {
  const node = document.createElement("div");
  node.className = "element";
  node.textContent = t.value;
  node.style.cssText = "visibility:hidden;left:-20000px";
  node.style.width = t.w + "px";
  if (t.font) node.style.fontFamily = t.font;
  if (t.bold) node.style.fontWeight = "700";
  if (t.italic) node.style.fontStyle = "italic";
  if (t.lineHeight) node.style.lineHeight = String(t.lineHeight);
  document.body.append(node);
  try {
    do {
      node.style.fontSize = t.size + "px";
      t.h = node.offsetHeight + 3;
      if (t.h <= limit || t.size <= 16) break;
      t.size -= 2;
    } while (true);
    if (t.h > limit)
      throw Error("書誌情報が長すぎます。著者名やタイトルを短くしてください。");
  } finally {
    node.remove();
  }
}
export function footnote(
  ref: Reference,
  page: Slide,
  width: number,
  numbered = false,
) {
  const rgb = page.bg.match(/[\da-f]{2}/gi)!.map((x) => parseInt(x, 16));
  const dark = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 < 145;
  const t = item(
    "text",
    64,
    0,
    numbered ? 90 : width - 128,
    32,
    numbered ? "[1]" : citationText(ref),
    20,
    dark ? "#ffffff" : "#455877",
  );
  fitText(t, 160);
  const obstacles = page.items.filter((o) => !isBackdrop(o, width));
  t.y = citationPosition(t, obstacles, 696);
  return {
    ...t,
    inlineTex: false,
    link: link(ref),
    citation: ref,
    numbered: numbered || undefined,
  };
}

// Choose the free vertical gap nearest to the citation's previous bottom edge.
function citationPosition(t: Item, items: Item[], bottom: number) {
  const obstacles = items
    .filter((o) => !o.hidden)
    .map(rotated)
    .filter((o) => o.x < t.x + t.w && o.x + o.w > t.x)
    .sort((a, b) => a.y - b.y);
  const preferred = bottom - t.h;
  let start = 16;
  let best: number | undefined;
  function consider(end: number) {
    if (end - start < t.h) return;
    const y = Math.max(start, Math.min(preferred, end - t.h));
    if (
      best === undefined ||
      Math.abs(y - preferred) < Math.abs(best - preferred)
    )
      best = y;
  }
  for (const o of obstacles) {
    consider(Math.min(696, o.y - 8));
    start = Math.max(start, o.y + o.h + 8);
  }
  consider(696);
  if (best === undefined && t.hidden)
    return Math.max(0, Math.min(preferred, 696 - t.h));
  if (best === undefined)
    throw Error(
      "引用が収まる余白がありません。スライド内に余白を作ってください。",
    );
  return best;
}
export function bibliography(
  refs: Reference[],
  width: number,
  colors: string[],
  numbered = false,
) {
  const pages: Slide[] = [];
  let y = 720;
  for (const [i, ref] of refs.entries()) {
    const value = [
      ref.authors,
      ref.year && "(" + ref.year + ")",
      ref.title,
      ref.journal,
      link(ref),
    ]
      .filter(Boolean)
      .join("  ·  ");
    const left = numbered ? 166 : 130;
    const entry = item(
      "text",
      left,
      0,
      width - left - 74,
      0,
      value,
      25,
      colors[1],
    );
    entry.inlineTex = false;
    entry.link = link(ref);
    fitText(entry, 490);
    if (y + entry.h > 660) {
      pages.push(
        slide([
          item(
            "text",
            72,
            54,
            width - 144,
            74,
            "参考文献",
            46,
            colors[1],
            true,
          ),
          item("rect", 74, 140, 72, 5, "", 1, colors[0]),
        ]),
      );
      y = 170;
    }
    entry.y = y;
    const label = item(
      "text",
      74,
      y,
      numbered ? 90 : 54,
      40,
      numbered ? "[" + (i + 1) + "]" : String(i + 1),
      24,
      colors[0],
      true,
    );
    pages.at(-1)!.items.push(label, entry);
    y += entry.h + 28;
  }
  return pages;
}
