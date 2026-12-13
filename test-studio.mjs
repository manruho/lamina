import { chromium } from "playwright";
import { unzipSync, strFromU8 } from "fflate";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1366, height: 800 } });
const errors = [];
p.on("pageerror", (err) => {
  console.log(err);
  errors.push(err.message);
});
p.on("console", (msg) => {
  if (msg.type() === "error") console.log(msg.text().slice(0, 200));
});
p.setDefaultTimeout(10000);
await p.goto(process.argv[2] ?? "http://localhost:4173/");
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const icon = (name) => p.getByTitle(name, { exact: true }).first().click();
await p.waitForSelector(".sheet");
if (!process.argv[2]?.includes("5173")) {
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.context().setOffline(true);
  await p.reload();
}
await click("グラフ");
await p.screenshot({ path: "/tmp/graph.png" });
await click("データを編集");
await p.getByLabel("2行 2列").fill("-3");
await p.locator(".dataDialog").getByTitle("折れ線").click();
await p.screenshot({ path: "/tmp/grid.png" });
await click("適用");
await click("表");
await click("書き出し");
const file = p.waitForEvent("download", { timeout: 40000 });
await click("PowerPoint（編集可能）");
await (await file).saveAs("/tmp/editable.pptx");
const zip = unzipSync(await readFile("/tmp/editable.pptx"));
const s1 = strFromU8(zip["ppt/slides/slide1.xml"]);
const shapeIds = Array.from(s1.matchAll(/<p:cNvPr id="(\d+)"/g), (m) => m[1]);
assert.ok(shapeIds.length > 3);
assert.equal(new Set(shapeIds).size, shapeIds.length);
assert.match(s1, /波の干渉と/);
assert.match(s1, /<a:tbl>/);
assert.match(s1, /<c:chart /);
assert.ok(
  Object.keys(zip).some(
    (k) =>
      k.startsWith("ppt/charts/chart") &&
      strFromU8(zip[k]).includes("<c:v>-3</c:v>"),
  ),
);
const math = zip["ppt/media/image-4-1.png"];
assert.ok(math);
const pixels = await p.evaluate(
  async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    return ctx
      .getImageData(0, 0, img.width, img.height)
      .data.filter((v, i) => i % 4 === 3 && v > 100).length;
  },
  "data:image/png;base64," + Buffer.from(math).toString("base64"),
);
assert.ok(pixels > 500, "equation has visible content");
await click("テンプレート");
await p.locator(".swatches button").nth(1).click();
await click("全8枚で新規作成");
assert.equal(await p.locator(".thumb").count(), 8);
await icon("オレンジ");
await click("テンプレート");
const gallery = p.locator(".gallery");
const designs = gallery.locator(".collectionGrid button");
assert.equal(await designs.count(), 8);
assert.equal(await gallery.locator(".swatches button").count(), 12);
for (let i = 0; i < 8; i++) {
  await designs.nth(i).click();
  await p.evaluate(() => document.fonts.ready.then(() => true));
  assert.equal(await gallery.locator(".templates button").count(), i ? 5 : 8);
  assert.equal(await gallery.locator(".katex-error").count(), 0);
  if (i === 2) await p.screenshot({ path: "/tmp/gallery-data.png" });
  const overflow = await gallery
    .locator(".templates .element")
    .evaluateAll((els) =>
      els
        .filter(
          (el) =>
            !el.querySelector("svg, .equation") &&
            (el.scrollHeight > el.offsetHeight + 2 ||
              el.scrollWidth > el.offsetWidth + 2),
        )
        .map((el) => el.textContent),
    );
  assert.deepEqual(overflow, []);
}
await designs.nth(1).click();
await gallery.getByTitle("ライラック").click();
await gallery.getByRole("button", { name: "定理", exact: true }).click();
assert.equal(await p.locator(".thumb").count(), 9);
await p.locator(".stage .equation .katex").waitFor();
await click("テンプレート");
await designs.nth(1).click();
await gallery.getByTitle("ライラック").click();
await click("全5枚で新規作成");
assert.equal(await p.locator(".thumb").count(), 5);
const font = p.locator(".rBand").getByLabel("フォント", { exact: true });
const bundled = await font
  .locator('optgroup[label*="内蔵"] option')
  .evaluateAll((options) => options.map((o) => o.value));
assert.equal(bundled.length, 12);
for (const face of bundled) {
  assert.ok(
    await p.evaluate(
      async (name) => (await document.fonts.load('28px "' + name + '"')).length,
      face,
    ),
    face,
  );
}
async function exportAs(name) {
  await click("書き出し");
  const download = p.waitForEvent("download");
  await click(name);
  return readFile(await (await download).path(), "utf8");
}
const json = await exportAs("JSON（Git 用）");
assert.equal(JSON.parse(json).palette, 11);
await click("ファイル");
await click("新規作成");
assert.equal(await p.locator(".thumb").count(), 1);
await p.locator('input[accept*=".lamina"]').setInputFiles({
  name: "seminar.json",
  mimeType: "application/json",
  buffer: Buffer.from(json),
});
await p
  .locator(".stage .element")
  .getByText("線形代数と幾何")
  .first()
  .waitFor();
const html = await exportAs("HTML スライド");
const viewer = await b.newPage();
await viewer.context().setOffline(true);
await viewer.setContent(html);
assert.deepEqual(
  await viewer.evaluate(async () => {
    const load = async (name) =>
      (await document.fonts.load('28px "' + name + '"')).length;
    return [await load("Shippori Mincho"), await load("Zen Maru Gothic")];
  }),
  [1, 0],
);
await viewer.close();
await click("ファイル");
await click("新規作成");
await click("図形");
await click("四角形");
await p.keyboard.press("Control+d");
await p.keyboard.press("Control+d");
await p.keyboard.press("Control+a");
await icon("左揃え");
const items = p.locator(".stage .element");
assert.equal(
  new Set(await items.evaluateAll((els) => els.map((el) => el.style.left)))
    .size,
  1,
);
await icon("グループ化");
await p.keyboard.press("Escape");
await items.last().click();
assert.equal(await p.locator(".stage .selected").count(), 3);
await icon("ロック");
await icon("ロック解除");
await items.last().click();
await icon("グループ解除");
await p.keyboard.press("Escape");
await items.last().click();
assert.equal(await p.locator(".stage .selected").count(), 1);
await p.screenshot({ path: "/tmp/selection.png" });
assert.deepEqual(errors, []);
await b.close();
console.log("Data editing, PPTX, alignment, grouping and locking passed");
