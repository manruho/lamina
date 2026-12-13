import { transitionKey, transitions } from "./effects";
import { jumpAction } from "./navigation";
import { strFromU8, strToU8, type Unzipped } from "fflate";
import type { Deck, Slide, Item } from "./model";
const pres = "http://schemas.openxmlformats.org/presentationml/2006/main";
const draw = "http://schemas.openxmlformats.org/drawingml/2006/main";
const rel =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const pkg = "http://schemas.openxmlformats.org/package/2006/relationships";
function parse(bytes: Uint8Array) {
  return new DOMParser().parseFromString(strFromU8(bytes), "application/xml");
}
function store(doc: Document) {
  return strToU8(new XMLSerializer().serializeToString(doc));
}

// Prefer native PowerPoint transitions. Use the closest portable equivalent
// for CSS effects such as blur and fold.
const pptTransitions: Record<
  keyof typeof transitions,
  [string, Record<string, string>?]
> = {
  fade: ["fade"],
  slide: ["push", { dir: "l" }],
  zoom: ["zoom"],
  wipe: ["wipe", { dir: "r" }],
  rise: ["push", { dir: "u" }],
  drop: ["push", { dir: "d" }],
  twirl: ["wheel"],
  iris: ["circle"],
  turn: ["split"],
  wipeLeft: ["wipe", { dir: "l" }],
  wipeUp: ["wipe", { dir: "u" }],
  wipeDown: ["wipe", { dir: "d" }],
  splitH: ["split", { orient: "vert", dir: "out" }],
  splitV: ["split", { orient: "horz", dir: "out" }],
  box: ["zoom", { dir: "out" }],
  diamond: ["diamond"],
  cross: ["plus"],
  blinds: ["blinds", { dir: "horz" }],
  wedge: ["wedge"],
  wheel: ["wheel", { spokes: "4" }],
  fold: ["split"],
  focusIn: ["fade"],
};
export function readTransition(node: Element | null) {
  if (!node) return "なし";
  // Box uses Zoom Out as an export approximation only.
  if (node.localName === "zoom") return transitions.zoom;
  const matches = (
    Object.keys(pptTransitions) as (keyof typeof transitions)[]
  ).filter((key) => {
    const [name, attrs] = pptTransitions[key];
    return (
      node.localName === name &&
      Object.entries(attrs ?? {}).every(
        ([attr, value]) => node.getAttribute(attr) === value,
      )
    );
  });
  // A directional variant is more specific than the generic wheel/split.
  const key = matches.find((key) => pptTransitions[key][1]) ?? matches[0];
  if (key) return transitions[key];
  return node.localName === "wipe" ? transitions.wipe : transitions.slide;
}

export function writeShow(xml: Document, s: Slide) {
  const root = xml.documentElement;
  if (s.skip) root.setAttribute("show", "0");
  const seconds = s.timings?.reduce((a, b) => a + b, 0) || s.advanceSeconds;
  const effect = transitionKey(s.transition);
  if (!seconds && !effect) return;
  const transition = xml.createElementNS(pres, "p:transition");
  if (seconds)
    transition.setAttribute("advTm", String(Math.round(seconds * 1000)));
  if (effect) {
    const [name, attrs] = pptTransitions[effect];
    const animation = xml.createElementNS(pres, "p:" + name);
    for (const [key, value] of Object.entries(attrs ?? {}))
      animation.setAttribute(key, value);
    transition.append(animation);
  }
  const duration = s.transitionDuration ?? 0.45;
  transition.setAttribute(
    "spd",
    duration > 1 ? "slow" : duration >= 0.6 ? "med" : "fast",
  );
  root.insertBefore(
    transition,
    Array.from(root.children).find((v) =>
      ["timing", "extLst"].includes(v.localName),
    ) ?? null,
  );
}

export function writeLinks(
  archive: Unzipped,
  deck: Deck,
  index: number,
  nodes: Element[],
  items: Item[],
) {
  const path = "ppt/slides/_rels/slide" + (index + 1) + ".xml.rels";
  const rels = parse(archive[path]);
  items.forEach((t, i) => {
    const node = nodes[i + 1];
    if (!node) return;
    if (t.kind === "audio") {
      // PptxGenJS emits videoFile for both players, even with an audio relationship.
      const video = node.parentElement?.getElementsByTagNameNS(
        draw,
        "videoFile",
      )[0];
      const id = video?.getAttributeNS(rel, "link");
      if (video && id) {
        const audio = node.ownerDocument.createElementNS(draw, "a:audioFile");
        audio.setAttributeNS(rel, "r:link", id);
        video.replaceWith(audio);
      }
      return;
    }
    if (!t.link || t.kind === "video") return;
    const click = node.ownerDocument.createElementNS(draw, "a:hlinkClick");
    if (jumpAction(t.link)) {
      click.setAttributeNS(rel, "r:id", "");
      click.setAttribute("action", t.link);
      node.prepend(click);
      return;
    }
    const internal = t.link.startsWith("#");
    const dest = deck.slides.findIndex((s) => "#" + s.id === t.link);
    if (internal ? dest < 0 : !/^https?:\/\//i.test(t.link)) return;
    const id = "laminaLink" + i;
    const r = rels.createElementNS(pkg, "Relationship");
    r.setAttribute("Id", id);
    r.setAttribute("Type", rel + (internal ? "/slide" : "/hyperlink"));
    r.setAttribute("Target", internal ? "slide" + (dest + 1) + ".xml" : t.link);
    if (!internal) r.setAttribute("TargetMode", "External");
    rels.documentElement.append(r);
    click.setAttributeNS(rel, "r:id", id);
    if (internal) click.setAttribute("action", "ppaction://hlinksldjump");
    node.prepend(click);
  });
  archive[path] = store(rels);
}

export function writeCustomShows(archive: Unzipped, d: Deck) {
  if (!d.shows?.length) return;
  const path = "ppt/presentation.xml";
  const xml = parse(archive[path]);
  const pages = Array.from(xml.getElementsByTagNameNS(pres, "sldId"));
  const list = xml.createElementNS(pres, "p:custShowLst");
  d.shows.forEach((show, i) => {
    const ids = xml.createElementNS(pres, "p:sldLst");
    for (const page of show.pages) {
      const index = d.slides.findIndex((s) => s.id === page);
      const id = pages[index]?.getAttributeNS(rel, "id");
      if (!id) continue;
      const ref = xml.createElementNS(pres, "p:sld");
      ref.setAttributeNS(rel, "r:id", id);
      ids.append(ref);
    }
    if (!ids.childElementCount) return;
    const custom = xml.createElementNS(pres, "p:custShow");
    custom.setAttribute("name", show.name);
    custom.setAttribute("id", String(i + 1));
    custom.append(ids);
    list.append(custom);
  });
  if (!list.childElementCount) return;
  const root = xml.documentElement;
  root.insertBefore(
    list,
    Array.from(root.children).find((v) =>
      [
        "photoAlbum",
        "custDataLst",
        "kinsoku",
        "defaultTextStyle",
        "modifyVerifier",
        "extLst",
      ].includes(v.localName),
    ) ?? null,
  );
  archive[path] = store(xml);
}
