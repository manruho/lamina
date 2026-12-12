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
  const color = (s: string) => /^#[0-9a-f]{6}$/i.test(s);
  function check(e: Item) {
    return (
      typeof e.id === "string" &&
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
      typeof e.value === "string" &&
      (e.kind !== "image" ||
        /^data:image\/(png|jpg|jpeg|webp|gif|svg\+xml);base64,/.test(
          e.value,
        )) &&
      ["serif", "sans-serif", "monospace"].includes(e.font)
    );
  }
  return (
    d?.version === 1 &&
    [1280, 960].includes(d.width) &&
    typeof d.title === "string" &&
    Array.isArray(d.slides) &&
    d.slides.length > 0 &&
    d.slides.every(
      (s) =>
        typeof s.id === "string" &&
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
  const [{ default: Pptx }, { toPng }] = await Promise.all([
    import("pptxgenjs"),
    import("html-to-image"),
  ]);
  const ppt = new Pptx();
  ppt.layout = d.width === 1280 ? "LAYOUT_WIDE" : "LAYOUT_4x3";
  await document.fonts.ready;
  const nodes = document.querySelectorAll<HTMLElement>(".print .paper");
  for (const [i, node] of Array.from(nodes).entries()) {
    const p = ppt.addSlide();
    p.addImage({
      data: await toPng(node, {
        pixelRatio: 1.5,
        preferredFontFormat: "woff2",
      }),
      x: 0,
      y: 0,
      w: "100%",
      h: "100%",
    });
    p.addNotes(d.slides[i].notes);
  }
  await ppt.writeFile({ fileName: d.title + ".pptx" });
}
