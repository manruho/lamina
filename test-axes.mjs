import PptxGenJS from "pptxgenjs";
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
async function dataset(rows) {
  await editor.locator("input[type=file]").setInputFiles({
    name: "a.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("t,試料\n" + rows),
  });
  await p.waitForFunction(
    (x) =>
      document.querySelectorAll(".cells tr")[1].querySelector("input").value ===
      x,
    rows.split(",")[0],
  );
}
await click("リセット");
await dataset("1700000000,1\n1700000001,3\n1700000002,5");
await label("線形近似と R²").check();
assert.match(await chart.textContent(), /2\(x − 1700000000\) \+ 1/);
await dataset("0,1000000\n1,3\n2,5");
await label("横軸対数").check();
assert.equal(await chart.locator("circle").count(), 2);
assert.ok(Number(await chart.locator("circle").last().getAttribute("cy")) < 46);
await editor.getByTitle("面グラフ").click();
await dataset("a,2\nb,4\nc,0\nd,8\ne,2");
await label("縦軸対数").check();
assert.equal(await chart.locator(".areaFill").count(), 2);
await click("適用");
const ppt = new PptxGenJS();
ppt
  .addSlide()
  .addChart(
    ppt.ChartType.bar,
    [{ name: "速度", labels: ["実験", "計算"], values: [12, 21] }],
    {
      x: 1,
      y: 1,
      w: 7,
      h: 4,
      barDir: "bar",
      showValAxisTitle: true,
      valAxisTitle: "速度 (m/s)",
      showCatAxisTitle: true,
      catAxisTitle: "方法",
      valAxisMaxVal: 25,
    },
  );
await p.locator('input[accept*=".lamina"]').setInputFiles({
  name: "bar.pptx",
  mimeType: "application/zip",
  buffer: Buffer.from(await ppt.write({ outputType: "arraybuffer" })),
});
await click("新しい資料で開く");
await p.locator(".sheet .chart").dblclick();
assert.equal(await label("横軸タイトル").inputValue(), "方法");
assert.equal(await label("縦軸タイトル").inputValue(), "速度 (m/s)");
assert.equal(await label("縦軸最大値").inputValue(), "25");
await click("リセット");
await editor.getByTitle("散布図").click();
await editor.locator("input[type=file]").setInputFiles({
  name: "measurements.csv",
  mimeType: "text/csv",
  buffer: Buffer.from(
    "x,試料 A,SD A,試料 B,SD B\n1,2,1,4,0.5\n2,4,1,5,\n3,6,4,6,2\n4,,100,,100",
  ),
});
await p.waitForFunction(
  () => document.querySelector(".cells input").value === "x",
);
await label("誤差棒（±）").check();
for (const view of ["表に変換", "円グラフ"]) {
  await editor.getByTitle(view).click();
  await editor.getByTitle("散布図").click();
  assert.ok(await label("誤差棒（±）").isChecked());
}
await label("線形近似と R²").check();
assert.equal(await chart.locator(".errorBar").count(), 5);
assert.equal(await chart.locator(".regression").count(), 2);
assert.equal(await chart.locator("circle").count(), 6);
assert.match(await chart.textContent(), /試料 A.*y = 2x/);
assert.match(await chart.textContent(), /試料 A ± SD A/);
assert.equal(await chart.locator("text").first().textContent(), "10");
await label("2行 3列").fill("-1");
assert.ok(await p.getByRole("button", { name: "適用" }).isDisabled());
await label("2行 3列").fill("3");
await label("縦軸対数").check();
assert.doesNotMatch(
  await chart.locator(".errorBar").first().getAttribute("d"),
  /NaN|Infinity/,
);
await label("縦軸対数").uncheck();
await label("線形近似と R²").uncheck();
await label("横軸タイトル").fill("時間 (s)");
await label("縦軸タイトル").fill("距離 (m)");
await p.screenshot({ path: "/tmp/error-bars.png" });
await click("適用");
const withBars = await exportChart();
await p.locator('input[accept*=".lamina"]').setInputFiles({
  name: "errors.pptx",
  mimeType: "application/zip",
  buffer: withBars,
});
await click("新しい資料で開く");
await p.locator(".sheet .errorBar").first().waitFor();
assert.equal(await p.locator(".sheet .errorBar").count(), 5);
await p.locator(".sheet .chart").dblclick();
await label("横軸最小値").fill("10");
await label("横軸最大値").fill("20");
await click("適用");
await p.keyboard.press("Escape");
await click("発表前チェック");
await p.getByText("グラフに表示できる値がありません").waitFor();
assert.deepEqual(errors, []);
await b.close();
console.log(
  "Axis validation, log filtering, linear fit and PowerPoint interchange passed",
);
