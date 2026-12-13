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

export function writeShow(xml: Document, s: Slide) {
  const root = xml.documentElement;
  if (s.skip) root.setAttribute("show", "0");
  const seconds = s.timings?.reduce((a, b) => a + b, 0) || s.advanceSeconds;
  const effect = new Map([
    ["フェード", "fade"],
    ["ワイプ", "wipe"],
    ["ズーム", "zoom"],
    ["スライド", "push"],
    ["浮き上がる", "push"],
    ["落下", "push"],
    ["円形", "circle"],
    ["回転", "wheel"],
    ["反転", "split"],
  ]).get(s.transition);
  if (!seconds && !effect) return;
  const transition = xml.createElementNS(pres, "p:transition");
  if (seconds)
    transition.setAttribute("advTm", String(Math.round(seconds * 1000)));
  if (effect) {
    const animation = xml.createElementNS(pres, "p:" + effect);
    if (effect === "push")
      animation.setAttribute(
        "dir",
        s.transition === "落下"
          ? "d"
          : s.transition === "浮き上がる"
            ? "u"
            : "l",
      );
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
