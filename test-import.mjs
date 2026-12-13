import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import PptxGenJS from "pptxgenjs";
import assert from "node:assert/strict";
const ppt = new PptxGenJS();
ppt.layout = "LAYOUT_4x3";
const s = ppt.addSlide();
s.background = { color: "F1F4F9" };
s.addText(
  [
    { text: "測定値", options: { bold: true, color: "275BED" } },
    { text: "の比較", options: { bold: false, color: "253443" } },
  ],
  { x: 0.4, y: 0.3, w: 8, h: 1, fontSize: 30 },
);
s.addNotes("非公開ノート");
s.addShape(ppt.ShapeType.hexagon, {
  x: 0.4,
  y: 2,
  w: 2,
  h: 1.5,
  fill: { color: "00B298" },
});
s.addImage({ path: "public/icon192.png", x: 7, y: 1.5, w: 2, h: 2 });
s.addTable(
  [
    ["条件", "値"],
    ["p, q", "3.2"],
  ],
  { x: 0.5, y: 4, w: 4, h: 2 },
);
s.addChart(
  ppt.ChartType.line,
  [{ name: "値", labels: ["A", "B", "C"], values: [-4, 0, 7] }],
  { x: 5, y: 4, w: 4, h: 2 },
);
const page = ppt.addSlide();
page.addText("結論", { x: 2, y: 2, w: 4, h: 1 });
const parts = unzipSync(
  new Uint8Array(await ppt.write({ outputType: "arraybuffer" })),
);
const xml = strFromU8(parts["ppt/presentation.xml"]);
const firstPage = "ppt/slides/slide1.xml";
parts[firstPage] = strToU8(
  strFromU8(parts[firstPage]).replace(
    "</p:clrMapOvr>",
    '</p:clrMapOvr><p:transition><p:zoom dir="out"/></p:transition>',
  ),
);
parts["ppt/presentation.xml"] = strToU8(
  xml.replace(/(<p:sldId [^>]*\/>)(\s*)(<p:sldId [^>]*\/>)/, "$3$2$1"),
);
const file = {
  name: "研究資料.pptx",
  mimeType:
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  buffer: Buffer.from(zipSync(parts)),
};
await writeFile("/tmp/source.pptx", file.buffer);
const browser = await chromium.launch();
const p = await browser.newPage();
p.setDefaultTimeout(11000);
const errors = [];
p.on("pageerror", (err) => {
  console.log(err);
  errors.push(err.message);
});
const url = process.argv[2] || "http://localhost:4173/";
await p.goto(url);
if (!url.includes("5173")) {
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.context().setOffline(true);
  await p.reload();
}
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const open = async (payload) => {
  await p.locator('input[accept=".pptx"]').setInputFiles(payload);
  await p.locator(".pptxDialog").waitFor();
};
const exportFile = async (type) => {
  await click("書き出し");
  const pending = p.waitForEvent("download", { timeout: 40000 });
  await click(type);
  return readFile(await (await pending).path());
};
const project = async () =>
  JSON.parse(
    strFromU8(
      unzipSync(await exportFile("Lamina ファイル"))["presentation.json"],
    ),
  );
await open(file);
assert.match(await p.locator(".importCanvas").innerText(), /結論/);
await click("2 枚目を確認");
await p.screenshot({ path: "/tmp/lamina-import.png" });
await click("1 枚目を選択");
await click("選択したページを挿入");
assert.equal(await p.locator(".thumb").count(), 7);
await p.keyboard.press("Control+z");
assert.equal(await p.locator(".thumb").count(), 6);
await open(file);
await click("新しい資料で開く");
const d = await project();
assert.equal(d.title, "研究資料");
assert.equal(d.width, 960);
assert.equal(d.slides[0].items[0].value, "結論");
const data = d.slides[1];
assert.equal(data.transition, "ズーム");
assert.equal(data.notes, "非公開ノート");
assert.equal(data.bg, "#f1f4f9");
assert.equal(data.items.find((t) => t.kind === "text").runs[0].bold, true);
assert.ok(data.items.some((t) => t.preset === "hexagon"));
assert.ok(
  data.items.some(
    (t) => t.kind === "image" && t.value.startsWith("data:image/png"),
  ),
);
assert.ok(
  data.items.some((t) => t.kind === "chart" && t.value.includes("A,-4")),
);
assert.ok(
  data.items.some((t) => t.kind === "table" && t.value.includes('"p, q"')),
);
await p.locator(".sheet .element").filter({ hasText: "結論" }).click();
await p.getByRole("button", { name: "プロパティ", exact: true }).click();
const area = p.locator(".props textarea");
await area.focus();
await area.evaluate((el) => {
  el.setSelectionRange(0, 1);
  el.dispatchEvent(new Event("select", { bubbles: true }));
});
await p.keyboard.press("ArrowLeft");
await p.keyboard.press("Shift+ArrowRight");
await p.getByTitle("選択範囲を太字").click();
await p.keyboard.press("Escape");
assert.equal(
  await p
    .locator(".sheet .element span")
    .first()
    .evaluate((el) => getComputedStyle(el).fontWeight),
  "700",
);
await click("図形");
await p.getByTitle("三角形", { exact: true }).click();
await click("数式");
// Start the next edit as soon as React commits the template, before the next frame.
await p
  .getByRole("button", { name: "行列", exact: true })
  .first()
  .evaluate(async (button) => {
    button.click();
    await Promise.resolve();
    const input = document.querySelector(".props textarea");
    if (
      document.activeElement !== input ||
      input.value.slice(input.selectionStart, input.selectionEnd) !== "a"
    )
      throw Error(
        "Matrix placeholder was not selected after inserting the template",
      );
  });
await p.locator(".stage .katex .mtable").waitFor();
await p.locator(".props textarea").fill("a^2+b^2=c^2");
assert.equal(await p.locator(".props textarea").inputValue(), "a^2+b^2=c^2");
await click("テキスト");
await p.locator(".stage textarea").fill("期待値 $E=mc^2$");
await p.keyboard.press("Escape");
await p.locator(".stage .mathInText .katex").waitFor();
const bytes = await exportFile("PowerPoint（編集可能）");
await writeFile("/tmp/reexport.pptx", bytes);
const reexport = unzipSync(bytes);
const slide2 = strFromU8(reexport["ppt/slides/slide2.xml"]);
const rich = slide2.match(
  /<a:p>(?:(?!<\/a:p>)[\s\S])*?測定値[\s\S]*?<\/a:p>/,
)?.[0];
assert.ok(rich);
assert.equal(rich.match(/<a:pPr/g).length, 1);
assert.match(rich, /b="1"[\s\S]*b="0"/);

await open({ ...file, buffer: bytes });
await click("新しい資料で開く");
const copy = await project();
assert.ok(
  copy.slides[0].items.some(
    (t) => t.kind === "math" && t.value === "a^2+b^2=c^2",
  ),
);
assert.ok(copy.slides[0].items.some((t) => t.preset === "triangle"));
assert.ok(copy.slides[0].items.some((t) => t.runs?.length));
assert.equal(copy.slides[1].notes, "非公開ノート");
assert.ok(copy.slides[0].items.some((t) => t.value === "期待値 $E=mc^2$"));
await p
  .locator('input[accept=".pptx"]')
  .setInputFiles({ ...file, buffer: Buffer.from("invalid") });
await p.locator(".toast").waitFor();
assert.equal(await p.locator(".thumb").count(), 2);
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "PowerPoint import, selection, styling, TeX, re-export and invalid files passed",
);
