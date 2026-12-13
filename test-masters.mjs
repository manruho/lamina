import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";
const b = await chromium.launch();
const context = await b.newContext({
  viewport: { width: 1360, height: 840 },
  permissions: ["clipboard-read", "clipboard-write"],
});
let p = await context.newPage();
const errors = [];
p.on("pageerror", (err) => {
  console.error(err);
  errors.push(err);
});
p.setDefaultTimeout(8000);
await p.goto(process.argv[2] || "http://localhost:4173");
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const thumb = (i) => p.locator(".thumb").nth(i);
async function save(name) {
  await click("書き出し");
  const wait = p.waitForEvent("download", { timeout: 45000 });
  await click(name);
  return readFile(await (await wait).path());
}
const master = () => p.locator(".masterLink").click();
await p.getByRole("button", { name: "プロパティ", exact: true }).click();
await p.getByLabel("資料名").fill("波動解析");
await master();
await p.locator(".masterTile").first().waitFor();
await p.getByLabel("適用先").selectOption("body");
await p.screenshot({ path: "/tmp/masters.png" });
await click("作成して編集");
await p.getByLabel("マスター名").fill("研究報告");
await p.locator(".sheet .element").filter({ hasText: "波動解析" }).click();
await p.locator(".props textarea").fill("材料研究室  ·  {{title}}");
await p.screenshot({ path: "/tmp/editmaster.png" });
await click("完了");
assert.doesNotMatch(await thumb(0).innerText(), /材料研究室/);
assert.match(await thumb(2).innerText(), /材料研究室  ·  波動解析/);
assert.match(await thumb(5).innerText(), /6 \/ 6/);
await click("スライドを追加");
assert.match(await p.locator(".sheet .inherited").innerText(), /3 \/ 7/);
await p.keyboard.press("Control+c");
await p.keyboard.press("Control+v");
await p.locator(".thumb").nth(7).waitFor();
assert.match(await p.locator(".sheet .inherited").innerText(), /4 \/ 8/);
await master();
await p.getByTitle("サイドライン", { exact: true }).click();
await click("適用");
assert.doesNotMatch(await thumb(3).innerText(), /材料研究室/);
await p.getByTitle("スライド一覧", { exact: true }).click();
await p.locator(".sortPage").nth(2).click();
await p.getByTitle("5 枚目を選択").click();
await p
  .getByLabel("選択したスライドのマスター")
  .selectOption({ label: "サイドライン" });
assert.doesNotMatch(await thumb(2).innerText(), /材料研究室/);
assert.doesNotMatch(await thumb(4).innerText(), /材料研究室/);
await p.locator(".sorter").getByTitle("元に戻す").click();
assert.match(await thumb(4).innerText(), /材料研究室/);
const subsetDownload = p.waitForEvent("download");
await p.getByTitle("選択したスライドを保存").click();
const sub = JSON.parse(
  strFromU8(
    unzipSync(await readFile(await (await subsetDownload).path()))[
      "presentation.json"
    ],
  ),
);
assert.equal(sub.masters.length, 1);
assert.equal(sub.slides.length, 2);
await click("完了");
await p.getByText("保存済み", { exact: true }).waitFor({ state: "attached" });
await p.reload();
await thumb(7).waitFor();
await click("プロパティ");
await thumb(1).click();
await click("発表");
await p.locator(".present .element").filter({ hasText: "2 / 8" }).waitFor();
await p.keyboard.press("Escape");
await p.pdf({ path: "/tmp/master.pdf", preferCSSPageSize: true });
const file = await save("Lamina ファイル");
const deck = JSON.parse(strFromU8(unzipSync(file)["presentation.json"]));
assert.equal(deck.masters.length, 2);
assert.equal(deck.slides[2].items.length, 0);
assert.equal(deck.slides[1].masterId, deck.slides[2].masterId);
const bytes = await save("PowerPoint（編集可能）");
await writeFile("/tmp/master.pptx", bytes);
const ppt = unzipSync(bytes);
assert.match(strFromU8(ppt["ppt/slides/slide2.xml"]), /材料研究室/);
assert.match(strFromU8(ppt["ppt/slides/slide3.xml"]), /3 \/ 8/);
assert.doesNotMatch(strFromU8(ppt["ppt/slides/slide4.xml"]), /材料研究室/);
await click("ファイル");
await click("新規作成");
await p.locator('input[accept*=".lamina"]').setInputFiles({
  name: "確認.lamina",
  mimeType: "application/zip",
  buffer: file,
});
await thumb(7).waitFor();
assert.match(await thumb(4).innerText(), /材料研究室/);
await thumb(1).click();
await master();
await click("マスターを削除");
assert.doesNotMatch(await thumb(1).innerText(), /材料研究室/);
await p.keyboard.press("Control+z");
assert.match(await thumb(1).innerText(), /材料研究室/);
await thumb(0).click();
await master();
await p.getByTitle("研究報告", { exact: true }).click();
await click("適用");
await master();
await p.getByTitle("サイドライン", { exact: true }).first().click();
await p.getByLabel("適用先").selectOption("body");
await click("適用");
assert.match(await thumb(0).innerText(), /材料研究室/);
assert.doesNotMatch(await thumb(1).innerText(), /材料研究室/);
await p.keyboard.press("Control+z");
await thumb(1).click();
await p.keyboard.press("Control+c");
await p.getByText("保存済み", { exact: true }).waitFor({ state: "attached" });
p = await p.context().newPage();
await p.goto(process.argv[2] || "http://localhost:4173");
await thumb(1).click();
await p.setViewportSize({ width: 320, height: 730 });
await click("ファイル");
await click("スライドマスター");
await p.locator(".masters").waitFor();
await p.screenshot({ path: "/tmp/master-small.png" });
await click("マスターを編集");
assert.ok(
  await p
    .locator(".masterHeader")
    .evaluate((el) => el.scrollWidth <= el.clientWidth),
);
await click("完了");
await click("ファイル");
await click("新規作成");
await p.keyboard.press("Control+v");
await thumb(1).waitFor();
await p.keyboard.press("Control+v");
await thumb(2).waitFor();
await p.setViewportSize({ width: 1280, height: 780 });
const pasted = JSON.parse(
  strFromU8(unzipSync(await save("Lamina ファイル"))["presentation.json"]),
);
assert.equal(pasted.masters.length, 1);
assert.equal(pasted.slides[1].masterId, pasted.slides[2].masterId);
assert.deepEqual(errors, []);
await b.close();
console.log(
  "Linked masters, fields, exceptions, clipboard, history, presentation and exports passed",
);
