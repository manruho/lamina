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
export function updateReference(
  deck: Deck,
  before: Reference,
  next: Reference,
) {
  const revise = (page: Slide) => {
    const items = page.items.slice();
    const master = deck.masters?.find((m) => m.id === page.masterId);
    items.forEach((t, index) => {
      if (!t.citation || referenceKey(t.citation) !== referenceKey(before))
        return;
      const revised = patchItem(t, {
        citation: next,
        value:
          t.value === citationText(t.citation) ? citationText(next) : t.value,
        link: t.link === link(t.citation) ? link(next) : t.link,
      });
      if (t.value !== revised.value) {
        fitText(revised, Math.max(160, t.h));
        revised.h = Math.max(t.h, revised.h);
        if (revised.h > t.h && !t.hidden) {
          revised.y = citationPosition(
            revised,
            [...(master?.items ?? []), ...items.filter((v) => v !== t)],
            deck.width,
            t.y + t.h,
          );
        }
      }
      items[index] = revised;
    });
    return { ...page, items };
  };
  return {
    ...deck,
    slides: deck.slides.map(revise),
    masters: deck.masters?.map(revise),
  };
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
export function footnote(ref: Reference, page: Slide, width: number) {
  const rgb = page.bg.match(/[\da-f]{2}/gi)!.map((x) => parseInt(x, 16));
  const dark = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 < 145;
  const t = item(
    "text",
    64,
    0,
    width - 128,
    32,
    citationText(ref),
    20,
    dark ? "#ffffff" : "#455877",
  );
  fitText(t, 160);
  t.y = citationPosition(t, page.items, width, 696);
  return { ...t, inlineTex: false, link: link(ref), citation: ref };
}

// Choose the free vertical gap nearest to the citation's previous bottom edge.
function citationPosition(
  t: Item,
  items: Item[],
  width: number,
  bottom: number,
) {
  const obstacles = items
    .filter((o) => !o.hidden && o.w * o.h < width * 720 * 0.85)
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
    const entry = item("text", 130, 0, width - 204, 0, value, 25, colors[1]);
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
      54,
      40,
      String(i + 1),
      24,
      colors[0],
      true,
    );
    pages.at(-1)!.items.push(label, entry);
    y += entry.h + 28;
  }
  return pages;
}
