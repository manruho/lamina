import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";
import assert from "node:assert/strict";

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(11000);
const errors = [];
p.on("pageerror", (err) => {
  console.error(err);
  errors.push(err);
});
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const tab = (name) => p.getByRole("tab", { name, exact: true }).click();
const dialog = p.getByRole("dialog");
const dismiss = () => p.keyboard.press("Escape");
async function download(name) {
  const event = p.waitForEvent("download", { timeout: 35000 });
  await click(name);
  return readFile(await (await event).path());
}
async function exportFile(name) {
  await click("書き出し");
  return download(name);
}
function project(bytes) {
  return JSON.parse(strFromU8(unzipSync(bytes)["presentation.json"]));
}

await p.goto(process.argv[2] || "http://localhost:4173/");
await tab("挿入");
await click("セクションと目次");
await dialog.getByLabel("3枚目のセクション名").fill("背景");
await dialog.getByLabel("5枚目のセクション名").fill("実験");
await dialog.getByRole("checkbox").check();
await click("リンク付き目次を1枚目の後に挿入");
await p.locator(".sheet").getByText("目次", { exact: true }).waitFor();
await click("日付とフッター");
await dialog.getByLabel("フッター", { exact: true }).fill("研究室");
await click("すべてに適用");
await p.locator(".sheet .inherited").getByText("研究室").waitFor();
await tab("校閲");
await click("コメント");
await dialog.getByLabel("コメント本文").fill("要確認");
await click("投稿");
await click("返信");
await dialog.getByLabel("コメント本文").fill("確認済み");
await click("投稿");
await click("解決");
await dismiss();
await tab("スライドショー");
await click("目的別スライドショー");
await dialog.getByLabel("ショー名").fill("短縮版");
await dialog.locator(".showLists button").nth(3).click();
await dialog.locator(".showLists button").nth(1).click();
await click("保存");
await click("目的別スライドショー");
await click("この順で発表");
await p
  .locator(".present")
  .getByText("研究背景と目的", { exact: true })
  .waitFor();
await p.keyboard.press("ArrowRight");
await p.locator(".present").getByText("目次", { exact: true }).waitFor();
await dismiss();
await p.locator(".present").waitFor({ state: "hidden" });
await click("発表プラン");
await dialog.getByLabel("2枚目 目標秒数").fill("60");
await click("発表に適用");
await click("自動送り");
await dialog.getByLabel("自動送りの間隔（秒）").fill("0.5");
await click("このページに適用");
await click("発表");
await p.locator(".present").getByText("本日の内容", { exact: true }).waitFor();
await dismiss();
await p.locator(".present").waitFor({ state: "hidden" });
await click("スライドを非表示");
await tab("挿入");
await click("手描き");
const box = await dialog.locator("svg.ink").boundingBox();
await p.mouse.move(box.x + 30, box.y + 30);
await p.mouse.down();
await p.mouse.move(box.x + 150, box.y + 70, { steps: 6 });
await p.mouse.up();
await click("描画を挿入");
await p.locator(".sheet img[alt=手描き]").waitFor();
await click("動画・音声と録音");
// A tenth of a second of mono PCM.
const wav = Buffer.alloc(1644);
wav.write("RIFF");
wav.writeUInt32LE(1636, 4);
wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(8000, 24);
wav.writeUInt32LE(16000, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36);
wav.writeUInt32LE(1600, 40);
await dialog
  .locator("input[type=file]")
  .setInputFiles({ name: "音声.wav", mimeType: "audio/wav", buffer: wav });
await dialog.getByRole("button", { name: "挿入", exact: true }).click();
const bytes = await exportFile("Lamina ファイル");
const deck = project(bytes);
assert.equal(deck.slides[1].seconds, 60);
assert.equal(deck.slides[1].advanceSeconds, 0.5);
assert.equal(deck.slides[1].comments[0].messages.length, 2);
assert.equal(deck.slides[1].comments[0].resolved, true);
assert.equal(deck.slides[1].items[1].link, "#" + deck.slides[3].id);
assert.equal(deck.slides[2].skip, true);
assert.equal(deck.shows[0].pages[0], deck.slides[3].id);
await p.locator('input[accept*=".lamina"]').setInputFiles({
  name: "確認.lamina",
  mimeType: "application/zip",
  buffer: bytes,
});
await p.locator(".thumb").first().getByText("1", { exact: true }).waitFor();
await click("書き出し");
await click("配布資料と一括出力");
await dialog.getByLabel("終了").fill("3");
await dialog.getByLabel("印刷形式").selectOption("2");
assert.equal(await p.locator(".handoutPage").count(), 1);
const pdf = await p.pdf({ preferCSSPageSize: true });
assert.equal(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length, 1);
const pngs = unzipSync(await download("PNG（ZIP）"));
assert.deepEqual(Object.keys(pngs), ["001.png", "002.png"]);
await dismiss();
const ppt = await exportFile("PowerPoint（編集可能）");
const archive = unzipSync(ppt);
assert.match(strFromU8(archive["ppt/slides/slide2.xml"]), /hlinkClick/);
assert.match(strFromU8(archive["ppt/slides/slide3.xml"]), /a:audioFile/);
await p.locator('input[accept=".pptx"]').setInputFiles({
  name: "test.pptx",
  mimeType:
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  buffer: ppt,
});
await p.locator(".pptxDialog").waitFor();
await click("新しい資料で開く");
const imported = project(await exportFile("Lamina ファイル"));
assert(
  imported.slides[1].items.some((t) => t.link === "#" + imported.slides[3].id),
);
assert.equal(imported.slides[3].section, "背景");
assert.equal(imported.slides[5].section, "実験");
assert.equal(imported.slides[1].advanceSeconds, 0.5);
assert.equal(imported.slides[1].seconds, undefined);
assert.equal(imported.slides[2].skip, true);
assert(imported.slides[2].items.some((t) => t.kind === "audio"));
assert.equal(imported.shows[0].pages[0], imported.slides[3].id);

await tab("挿入");
await click("まとめて作成");
await dialog
  .getByLabel("アウトラインから作成")
  .fill("# 評価\n- 精度\n- 速度\n\n今後の課題\n今後の課題");
await click("2 枚を挿入");
await p.locator(".sheet").getByText("評価", { exact: true }).waitFor();
await click("まとめて作成");
await click("フォトアルバム");
await dialog.getByLabel("写真を選択").setInputFiles([
  {
    name: "装置.png",
    mimeType: "image/png",
    buffer: Buffer.from(pngs["001.png"]),
  },
  {
    name: "試料.png",
    mimeType: "image/png",
    buffer: Buffer.from(pngs["002.png"]),
  },
]);
await click("2 枚を挿入");
await p.locator(".sheet img[alt=装置]").waitFor();
await tab("デザイン");
await click("フォントの置換");
await dialog.getByLabel("置換前").selectOption("sans-serif");
await dialog.getByLabel("置換後").selectOption("serif");
await click("すべて置換");
await tab("画面切り替え");
await click("円形");
await tab("ホーム");
await click("表");
await click("データを編集");
const grid = p.locator(".dataDialog");
await grid.getByTitle("行を追加").click();
await grid.getByLabel("2行 2列").fill("1e2");
await grid.getByLabel("3行 2列").fill("3x");
await grid.getByLabel("4行 2列").fill("20");
await grid.getByText("昇順", { exact: true }).click();
assert.equal(await grid.getByLabel("2行 2列").inputValue(), "20");
assert.equal(await grid.getByLabel("3行 2列").inputValue(), "1e2");
await grid.getByLabel("2行 2列").click();
await click("選択行を削除");
await grid.getByLabel("2行 2列").fill("10");
await grid.getByLabel("3行 2列").fill("2.01");
await grid.getByText("昇順", { exact: true }).click();
assert.equal(await grid.getByLabel("2行 1列").inputValue(), "B");
await click("上に行を挿入");
await click("左に列を挿入");
await grid.getByLabel("見出しの色").selectOption("#d5f5eb");
await grid.getByLabel("縞模様").check();
await click("適用");
const edited = project(await exportFile("Lamina ファイル"));
assert.equal(edited.slides[1].items[1].value, "• 精度\n• 速度");
assert.equal(edited.slides[2].transition, "円形");
assert.equal(edited.slides[2].items[1].font, "serif");
assert.equal(edited.slides[3].items[0].alt, "試料");
const table = edited.slides[2].items.find((t) => t.kind === "table");
assert.equal(table.tableHeader, "#d5f5eb");
assert.equal(table.banded, true);
assert.match(table.value, /B,,2\.01/);
await click("書き出し");
await click("配布資料と一括出力");
const outline = await download("本文とノート（TXT）");
assert.match(outline.toString(), /5\. 今後の課題\n今後の課題/);
await dismiss();
await tab("スライドショー");
await click("自動送りを記録");
await p.locator(".recordClock").waitFor();
await p.keyboard.press("ArrowRight");
await p.locator(".present").getByText("評価", { exact: true }).waitFor();
await p.locator(".present").getByTitle("記録を保存して終了").click();
await p.locator(".present").waitFor({ state: "hidden" });
const rehearsed = project(await exportFile("Lamina ファイル"));
assert(rehearsed.slides[0].timings[0] >= 0.1);
assert(rehearsed.slides[1].timings[0] >= 0.1);
await click("自動送り");
await dialog.getByLabel("切り替え効果の長さ（秒）").fill("1.1");
await click("すべてに適用");
const retimed = project(await exportFile("Lamina ファイル"));
assert.deepEqual(retimed.slides[0].timings, rehearsed.slides[0].timings);
assert.equal(retimed.slides[1].transitionDuration, 1.1);
await click("自動送りを記録");
await p.locator(".recordClock").waitFor();
await p.keyboard.press("End");
await p.keyboard.press("ArrowRight");
await p.locator(".recordClock").waitFor();
await dismiss();
await p.locator(".present").waitFor({ state: "hidden" });
assert.deepEqual(
  project(await exportFile("Lamina ファイル")).slides,
  retimed.slides,
);
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "Sections, comments, custom shows, ink, audio, handouts and PPTX round trip passed",
);
