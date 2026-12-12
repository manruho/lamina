// Preserve KaTeX's relative units and nested layout. Flattening computed styles
// changes the advance widths and vertical positions of mathematical operators.
let embedded: Promise<string> | undefined;
async function css() {
  const rules = Array.from(document.styleSheets).flatMap((sheet) =>
    Array.from(sheet.cssRules),
  );
  const styles = await Promise.all(
    rules.map(async (rule) => {
      if (rule.type !== CSSRule.FONT_FACE_RULE) return rule.cssText;
      const match = rule.cssText.match(/url\(["']?([^"')]*?\.woff2)["']?\)/);
      if (!match) return "";
      const url = new URL(
        match[1],
        rule.parentStyleSheet?.href || location.href,
      );
      if (url.origin !== location.origin) return "";
      const res = await fetch(url);
      if (!res.ok) throw Error("Font loading failed");
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        res.blob().then((blob) => reader.readAsDataURL(blob), reject);
      });
      return rule.cssText.replace(
        /src:[^;]+;/,
        'src:url("' + data + '") format("woff2");',
      );
    }),
  );
  return styles.join("\n");
}
export async function raster(node: HTMLElement, ratio = 2, element = false) {
  let w = node.offsetWidth,
    h = node.offsetHeight;
  const root = document.createElement("div");
  const style = document.createElement("style");
  style.textContent = await (embedded ??= css());
  const layer = node.cloneNode(true) as HTMLElement;
  if (element)
    Object.assign(layer.style, { top: "0", left: "0", transform: "none" });
  if (element && node.querySelector(".equation,table")) {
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
  root.append(style, layer);
  const xml = new XMLSerializer().serializeToString(root);
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    w * ratio +
    '" height="' +
    h * ratio +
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
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  canvas.getContext("2d")!.drawImage(img, 0, 0);
  return canvas;
}
