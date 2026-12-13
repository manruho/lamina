import { licenses } from "./typefaces";

const embedded = new Map<string, Promise<string>>();

async function fontData(url: URL) {
  const res = await fetch(url);
  if (!res.ok) throw Error("Font loading failed");
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Preserve the KaTeX styles and only embed the extra typefaces used by this export.
export async function css(container: HTMLElement) {
  const families = new Set<string>();
  for (const element of [
    container,
    ...container.querySelectorAll<HTMLElement>(".element"),
  ]) {
    families.add(element.style.fontFamily.replace(/["']/g, ""));
  }
  const rules = Array.from(document.styleSheets).flatMap((sheet) =>
    Array.from(sheet.cssRules),
  );
  const styles = await Promise.all(
    rules.map(async (rule) => {
      if (!(rule instanceof CSSFontFaceRule)) return rule.cssText;
      const family = rule.style.fontFamily.replace(/["']/g, "");
      if (Object.hasOwn(licenses, family) && !families.has(family)) return "";
      const match = rule.cssText.match(/url\(["']?([^"')]*?\.woff2)["']?\)/);
      if (!match) return "";
      const url = new URL(
        match[1],
        rule.parentStyleSheet?.href || location.href,
      );
      if (url.origin !== location.origin) return "";
      let data = embedded.get(url.href);
      if (!data) {
        data = fontData(url).catch((error) => {
          embedded.delete(url.href);
          throw error;
        });
        embedded.set(url.href, data);
      }
      return rule.cssText.replace(
        /src:[^;]+;/,
        'src:url("' + (await data) + '") format("woff2");',
      );
    }),
  );
  for (const family of families) {
    if (Object.hasOwn(licenses, family))
      styles.push("/* " + licenses[family] + " */");
  }
  return styles.join("\n");
}
export async function raster(node: HTMLElement, ratio = 2, element = false) {
  let w = node.offsetWidth,
    h = node.offsetHeight;
  const root = document.createElement("div");
  const style = document.createElement("style");
  style.textContent = await css(node);
  const layer = node.cloneNode(true) as HTMLElement;
  if (element)
    Object.assign(layer.style, { top: "0", left: "0", transform: "none" });
  if (
    element &&
    !node.querySelector(".nodeLabel") &&
    node.querySelector(".equation,table,.mathInText")
  ) {
    // Measure overflow before clipping. Equal padding keeps the rotation pivot.
    const staging = document.createElement("div");
    Object.assign(staging.style, {
      position: "fixed",
      left: "-50000px",
      top: "0",
      visibility: "hidden",
    });
    staging.append(layer);
    document.body.append(staging);
    const rect = layer.getBoundingClientRect();
    let dx = 0,
      dy = 0;
    for (const el of layer.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      dx = Math.max(dx, rect.left - r.left, r.right - rect.right);
      dy = Math.max(dy, rect.top - r.top, r.bottom - rect.bottom);
    }
    staging.remove();
    const left = Math.ceil(dx) + 2,
      top = Math.ceil(dy) + 2;
    w += 2 * left;
    h += 2 * top;
    Object.assign(layer.style, { left: left + "px", top: top + "px" });
  }
  // Keep the logical bounds separate from the physical bitmap. A rotated
  // or overflowing table can be much taller than the full slide.
  if (!w || !h) throw Error("empty image");
  const resolution = Math.min(
    ratio,
    8192 / w,
    8192 / h,
    Math.sqrt(12_000_000 / (w * h)),
  );
  root.append(style, layer);
  const xml = new XMLSerializer().serializeToString(root);
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    w * resolution +
    '" height="' +
    h * resolution +
    '" viewBox="0 0 ' +
    w +
    " " +
    h +
    '"><foreignObject width="100%" height="100%">' +
    xml +
    "</foreignObject></svg>";
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.dataset.logicalWidth = String(w);
  canvas.dataset.logicalHeight = String(h);
  canvas.width = Math.max(1, Math.round(w * resolution));
  canvas.height = Math.max(1, Math.round(h * resolution));
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}
