import type { Deck } from "./model";
import { download, valid } from "./files";
import { css } from "./raster";

export const papers = { A0: [1189, 841], A1: [841, 594], A4: [297, 210] };

export function printStyles(d: Deck) {
  if (!d.paper) return "@page{size:" + d.width + "px 720px;margin:0}";
  const [w, h] = papers[d.paper];
  const zoom = (Math.min(w / d.width, h / 720) * 96) / 25.4;
  return (
    "@page{size:" +
    w +
    "mm " +
    h +
    "mm;margin:0}@media print{.print .paper,.frame .paper{zoom:" +
    zoom +
    "}}"
  );
}
export async function printPDF() {
  await Promise.all(
    Array.from(
      document.querySelectorAll<HTMLImageElement>(".print img"),
      (img) => img.decode(),
    ),
  );
  await document.fonts.ready;
  window.print();
}

export async function readJson(file: File): Promise<Deck> {
  if (file.size >= 268435456) throw Error("size");
  const deck = JSON.parse(await file.text());
  if (!valid(deck)) throw Error("invalid");
  return { ...deck, id: crypto.randomUUID() };
}
export function saveJson(d: Deck) {
  download(
    new Blob([JSON.stringify(d, null, 2) + "\n"], { type: "application/json" }),
    d.title + ".lamina.json",
  );
}

// Clone rendered, visible content only. The exported file has no editor state or speaker notes.
export async function saveHTML(d: Deck) {
  const nodes = document.querySelectorAll<HTMLElement>(".print > .paper");
  if (!d.slides.some((s) => !s.skip)) throw Error("empty");
  const doc = document.implementation.createHTMLDocument(d.title);
  doc.documentElement.lang = "ja";
  const style = doc.createElement("style");
  style.textContent =
    (await css()) +
    "\n" +
    printStyles(d) +
    "\n" +
    [
      "@media screen {body {margin:0; background:#111827; overflow:auto} html{scroll-snap-type:y mandatory}",
      ".frame{height:100dvh;display:flex;justify-content:center;align-items:center;scroll-snap-align:start;overflow:hidden}",
      ".frame .paper{flex:none;transform-origin:center;transform:scale(min(calc(100vw / " +
        d.width +
        "px),calc(100dvh / 720px)))}}",
      "@media print{.frame{break-after:page}.frame:last-of-type{break-after:auto}body{margin:0}}",
    ].join("\n");
  doc.head.append(style);
  const meta = doc.createElement("meta");
  meta.setAttribute("charset", "utf-8");
  doc.head.prepend(meta);
  d.slides.forEach((s, i) => {
    if (s.skip) return;
    const frame = doc.createElement("div");
    frame.className = "frame";
    frame.append(doc.importNode(nodes[i], true));
    doc.body.append(frame);
  });
  const script = doc.createElement("script");
  script.textContent =
    "addEventListener('keydown',event=>{const keys={ArrowRight:1,ArrowLeft:-1,' ':1};if(Object.hasOwn(keys,event.key)){event.preventDefault();scrollBy(0,keys[event.key]*innerHeight)}})";
  doc.body.append(script);
  download(
    new Blob(["<!doctype html>", doc.documentElement.outerHTML], {
      type: "text/html",
    }),
    d.title + ".html",
  );
}
