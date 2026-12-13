import { type Deck, type Item, type Slide, type Reference } from "./model";
import { referenceKey, uniqueReferences } from "./bibliography";
import { patchItem } from "./runs";

export function citationOrder(d: Deck) {
  const refs: Reference[] = [];
  const masters = new Map(d.masters?.map((m) => [m.id, m]));
  const seen = new Set<string>();
  for (const page of d.slides) {
    if (page.skip) continue;
    const master = page.masterId && masters.get(page.masterId);
    if (master && !seen.has(master.id)) {
      collect(master);
      seen.add(master.id);
    }
    collect(page);
  }
  function collect(page: Slide) {
    for (const t of page.items)
      if (t.numbered && t.citation && !t.hidden) refs.push(t.citation);
  }
  return uniqueReferences(refs);
}

export function numberedTargets(d: Deck) {
  const counts = new Map<string, number>();
  const targets = new Map<string, { page: Slide; label: string }>();
  for (const page of d.slides) {
    if (page.skip) continue;
    for (const t of page.items) {
      if (t.hidden || !t.numberAs) continue;
      const next = (counts.get(t.numberAs) ?? 0) + 1;
      counts.set(t.numberAs, next);
      targets.set(t.id, {
        page,
        label:
          t.numberAs === "式" ? "式 (" + next + ")" : t.numberAs + " " + next,
      });
    }
  }
  return targets;
}

// Keep the displayed text in the document so plain-text search and PPTX use the same labels.
export function renumber(d: Deck): Deck {
  const refs = new Map(
    citationOrder(d).map((ref, i) => [referenceKey(ref), "[" + (i + 1) + "]"]),
  );
  const targets = numberedTargets(d);
  function update(t: Item) {
    if (t.numbered && t.citation) {
      const value = refs.get(referenceKey(t.citation)) ?? "[–]";
      if (value !== t.value) return patchItem(t, { value });
    }
    if (t.xref) {
      const target = targets.get(t.xref);
      const value = target?.label ?? "参照先なし";
      const link = target ? "#" + target.page.id : undefined;
      if (value !== t.value || link !== t.link)
        return patchItem(t, { value, link });
    }
    return t;
  }
  function revise(s: Slide) {
    const items = s.items.map(update);
    return items.some((t, i) => s.items[i] !== t) ? { ...s, items } : s;
  }
  const slides = d.slides.map(revise);
  const masters = d.masters?.map(revise);
  if (
    slides.every((s, i) => s === d.slides[i]) &&
    !masters?.some((s, i) => s !== d.masters?.[i])
  )
    return d;
  return { ...d, slides, masters };
}
