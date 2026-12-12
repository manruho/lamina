import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1320, height: 870 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e));
p.setDefaultTimeout(10000);
await p.goto(process.argv[2] || "http://localhost:4173");
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const editor = p.locator(".dataDialog");
const label = (name) => editor.getByLabel(name, { exact: true });
const chart = p.locator(".dataPreview .chart");
async function exportChart() {
  await click("書き出し");
  const wait = p.waitForEvent("download", { timeout: 40000 });
  await click("PowerPoint（編集可能）");
  return readFile(await (await wait).path());
}
await click("ファイル");
await click("新規作成");
await click("グラフ");
await click("データを編集");
await editor.locator("input[type=file]").setInputFiles({
  name: "fit.csv",
  mimeType: "text/csv",
  buffer: Buffer.from("t,試料\n0,1\n1,3\n2,5\n3,7\n4,9"),
});
await p.waitForFunction(
  () => document.querySelector(".cells input").value === "t",
);
await editor.getByTitle("散布図").click();
await label("横軸タイトル").fill("時間 (s)");
await label("縦軸タイトル").fill("距離 (m)");
await label("縦軸最小値").fill("2");
await label("縦軸最大値").fill("1");
assert.ok(await p.getByRole("button", { name: "適用" }).isDisabled());
await label("縦軸最小値").fill("0");
await label("縦軸最大値").fill("10");
await label("線形近似と R²").check();
assert.match(await chart.textContent(), /y = 2x \+ 1.*R² = 1/);
await p.screenshot({ path: "/tmp/axes.png" });
await label("横軸対数").check();
assert.equal(await chart.locator("circle").count(), 4);
await label("横軸対数").uncheck();
await click("適用");
const bytes = await exportChart();
const archive = unzipSync(bytes);
assert.match(strFromU8(archive["ppt/slides/slide1.xml"]), /Lamina:v2:/);
await p.locator('input[accept*=".lamina"]').setInputFiles({
  name: "chart.pptx",
  mimeType: "application/zip",
  buffer: bytes,
});
await click("新しい資料で開く");
await p.locator(".sheet .regression").waitFor();
await p.locator(".sheet .chart").dblclick();
await label("線形近似と R²").uncheck();
await click("適用");
const nativeBytes = await exportChart();
const native = unzipSync(nativeBytes);
const xml = strFromU8(
  native[Object.keys(native).find((k) => /charts\/chart\d+.xml$/.test(k))],
);
assert.match(xml, /距離 \(m\)/);
assert.match(xml, /時間 \(s\)/);
assert.match(xml, /max val="10"/);
await p.locator('input[accept*=".lamina"]').setInputFiles({
  name: "native.pptx",
  mimeType: "application/zip",
  buffer: nativeBytes,
});
await click("新しい資料で開く");
await p.locator(".sheet .chart").dblclick();
assert.equal(await label("横軸タイトル").inputValue(), "時間 (s)");
assert.equal(await label("縦軸タイトル").inputValue(), "距離 (m)");
assert.equal(await label("縦軸最大値").inputValue(), "10");
assert.deepEqual(errors, []);
await b.close();
console.log(
  "Axis validation, log filtering, linear fit and PowerPoint interchange passed",
);
