import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const b = await chromium.launch();
const p = await b.newPage();
p.setDefaultTimeout(10000);
await p.addInitScript(() => {
  window.calls = 0;
  window.showSaveFilePicker = async () => {
    const root = await navigator.storage.getDirectory();
    const h = await root.getFileHandle("test" + ++window.calls + ".lamina", {
      create: true,
    });
    if (window.calls !== 1) return h;
    const orig = h.createWritable.bind(h);
    h.createWritable = async () => {
      const writer = await orig();
      const close = writer.close.bind(writer);
      writer.close = async () => {
        await new Promise((r) => (window.finish = r));
        await close();
        window.done = true;
      };
      return writer;
    };
    return h;
  };
});
await p.goto(process.argv[2] || "http://localhost:4173/");
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
await click("グラフ");
await click("データを編集");
const cell = (i, j) => p.getByLabel(i + "行 " + j + "列", { exact: true });
await cell(2, 2).fill("-0.003");
const file = p.waitForEvent("download");
await p.getByTitle("CSV 保存").click();
const text = await readFile(await (await file).path(), "utf8");
assert.match(text, /,\-0.003,/);
await cell(2, 1).evaluate((el) => {
  const data = new DataTransfer();
  data.setData("text/plain", "10\t12\t3\n\n12\t17\t\n");
  el.dispatchEvent(
    new ClipboardEvent("paste", {
      clipboardData: data,
      bubbles: true,
      cancelable: true,
    }),
  );
});
assert.equal(await cell(3, 2).inputValue(), "");
assert.equal(await cell(4, 3).inputValue(), "");
await p
  .locator('.dataDialog input[type="file"]')
  .setInputFiles({
    name: "data.csv",
    mimeType: "text/csv",
    buffer: Buffer.from('x,"a\tb"\n,-1\n1,2\nNA,9\n5,10'),
  });
await p.waitForFunction(
  () => document.querySelector(".cells input").value === "x",
);
assert.equal(await cell(1, 2).inputValue(), "a\tb");
await p.locator(".dataDialog").getByTitle("散布図").click();
assert.equal(await p.locator(".dataPreview circle").count(), 2);
await click("適用");
await p.keyboard.press("Control+s");
await p.waitForFunction(() => window.finish !== undefined);
await click("ファイル");
await click("新規作成");
await p.evaluate(() => window.finish());
await p.waitForFunction(() => window.done);
await p.waitForTimeout(100);
await p.keyboard.press("Control+s");
await p.waitForFunction(() => window.calls === 2);
await b.close();
console.log("CSV, blank ranges, scatter data and file handle isolation passed");
