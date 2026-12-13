import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
import { strFromU8, unzipSync, zipSync, strToU8 } from "fflate";
import assert from "node:assert/strict";
const b = await chromium.launch(),
  p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e));
await p.goto(process.argv[2] || "http://localhost:4173");
p.setDefaultTimeout(7000);
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const tab = (name) => p.getByRole("tab", { name, exact: true }).click();
const sheet = p.locator(".sheet");
const node = (label) => sheet.locator(".element").filter({ hasText: label });
const lines = sheet.locator(".element").filter({ has: p.locator("svg line") });
async function save(type) {
  await click("書き出し");
  const pending = p.waitForEvent("download", { timeout: 40000 });
  await click(type);
  return readFile(await (await pending).path());
}
async function items() {
  return JSON.parse(
    strFromU8(unzipSync(await save("Lamina ファイル"))["presentation.json"]),
  ).slides[0].items;
}
await click("ファイル");
await click("新規作成");
await tab("挿入");
for (const name of ["階層図", "分岐図", "循環図"]) {
  await click(name);
  assert.equal(await sheet.locator(".nodeLabel").count(), 4);
  await p.keyboard.press("Control+z");
}
await click("工程図");
await tab("ホーム");
await p.keyboard.press("Escape");
await node("試料").click();
await sheet.locator(".wireStart").click();
await sheet.locator("textarea").fill("対照群");
await p.keyboard.press("Escape");
await node("対照群").click();
await tab("書式");
await p.getByTitle("楕円に変更").click();
assert.equal(await lines.count(), 4);
await p.keyboard.press("Delete");
assert.equal(await lines.count(), 3);
await tab("ホーム");
await node("試料").click();
await node("前処理").click({ modifiers: ["Shift"] });
await p.keyboard.press("Control+d");
assert.equal(await lines.count(), 4);
await p.keyboard.press("Control+z");
await p.keyboard.press("Escape");
await node("前処理").dblclick();
await sheet.locator("textarea").fill("温度 $T^2$");
await p.keyboard.press("Escape");
await sheet.locator(".mathInText .katex").first().waitFor();
await node("試料").click();
const start = await node("試料").boundingBox();
await p.mouse.move(start.x + 40, start.y + 20);
await p.mouse.down();
await p.mouse.move(start.x + 40, start.y - 90, { steps: 10 });
await p.mouse.up();
const angle = await lines.first().evaluate((el) => el.style.transform);
assert.notEqual(angle, "rotate(0deg)");
await sheet.locator(".wireStart").dragTo(node("測定"));
assert.equal(await lines.count(), 4);
assert.equal(await p.getByText("位置とサイズ", { exact: true }).count(), 0);
await p.getByRole("button", { name: "プロパティ", exact: true }).click();
await p.getByTitle("双方向", { exact: true }).click();
await p.getByLabel("線種", { exact: true }).selectOption("dash");
const first = await items();
assert.equal(first.filter((t) => t.from).length, 4);
assert.ok(first.some((t) => t.from && t.both && t.dashed));
await node("解析").click();
await p.getByLabel("塗りの不透明度").fill("0.2");
const ppt = await save("PowerPoint（編集可能）");
await writeFile("/tmp/lamina-diagram.pptx", ppt);
const xml = strFromU8(unzipSync(ppt)["ppt/slides/slide1.xml"]);
assert.equal(xml.match(/<p:cxnSp>/g)?.length, 4);
assert.match(xml, /<a:t>試料<\/a:t>/);
await p.locator('input[accept=".pptx"]').setInputFiles({
  name: "diagram.pptx",
  mimeType:
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  buffer: ppt,
});
await click("新しい資料で開く");
const restored = await items();
assert.equal(restored.find((t) => t.value === "解析").fillOpacity, 0.2);
assert.equal(
  await node("解析").evaluate((el) => getComputedStyle(el).opacity),
  "1",
);
assert.equal(restored.filter((t) => t.from && t.to).length, 4);
assert.ok(
  restored.some(
    (t) =>
      t.kind === "rect" && t.value === "試料" && t.bold && t.align === "center",
  ),
);
assert.ok(restored.some((t) => t.from && t.both && t.dashed));
assert.ok(restored.some((t) => t.kind === "rect" && t.value === "温度 $T^2$"));
await node("試料").click();
await p.keyboard.press("Delete");
assert.equal(await lines.count(), 2);
await p.keyboard.press("Control+z");
assert.equal(await lines.count(), 4);
await p.keyboard.press("Control+a");
await p.keyboard.press("Control+d");
const copies = await items();
assert.equal(copies.length, 16);
const cloned = new Set(copies.slice(8).map((t) => t.id));
assert.equal(
  copies.filter((t) => cloned.has(t.from) && cloned.has(t.to)).length,
  4,
);
const doc = JSON.parse(
  strFromU8(unzipSync(await save("Lamina ファイル"))["presentation.json"]),
);
const base = restored.find((t) => t.value === "試料");
const shape = (id, x, y) => ({
  ...base,
  x,
  y,
  id,
  value: id,
  w: 200,
  h: 150,
  radius: 0,
});
doc.slides[0].items = [
  { ...shape("source", 80, 320), preset: "rtTriangle" },
  shape("bottom", 680, 320),
  { ...shape("top", 680, 320), kind: "ellipse" },
  {
    ...shape("overflow", 400, 60),
    h: 25,
    value: "実験結果回収\n２行目\n３行目",
  },
];
await p
  .locator('input[accept*=".lamina,.pptx"]')
  .setInputFiles({
    name: "overlap.lamina",
    mimeType: "application/zip",
    buffer: Buffer.from(
      zipSync({ "presentation.json": strToU8(JSON.stringify(doc)) }),
    ),
  });
await node("source").click();
await sheet
  .locator(".wireStart")
  .dragTo(node("top"), { targetPosition: { x: 8, y: 8 } });
const link = (await items()).find((t) => t.from);
assert.equal(link.to, "bottom");
assert.equal(link.x, 180);
assert.equal(
  await node("３行目")
    .locator(".nodeLabel")
    .evaluate((el) => getComputedStyle(el).overflow),
  "visible",
);
await node("top").dblclick();
const labelEditor = sheet.locator(".nodeLabel textarea");
await labelEditor.fill("試料\n前処理\n測定");
assert.ok(
  await labelEditor.evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
  "Three lines should fit in the 150px-high shape while editing",
);
assert.deepEqual(errors, []);
await b.close();
console.log(
  "Diagram layouts, attached connectors, copy, deletion, undo, TeX and PPTX interchange passed",
);
