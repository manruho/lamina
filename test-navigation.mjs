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
const insert = () =>
  dialog.getByRole("button", { name: "挿入", exact: true }).click();
await tab("挿入");
await click("操作ボタン");
await dialog.getByLabel("クリック時の動作").selectOption("lastslideviewed");
await dialog.getByLabel("ラベル").fill("元に戻る");
await insert();
await p.locator(".sheet").getByText("元に戻る").waitFor();
await click("アイコン");
await p.screenshot({ path: "/tmp/lamina-icons.png" });
await dialog.getByLabel("アイコンを検索").fill("顕微鏡");
await dialog.getByTitle("顕微鏡").click();
await dialog
  .getByLabel("クリック時の動作")
  .selectOption({ label: "次のスライド" });
await insert();
await p.locator('.sheet img[alt="顕微鏡"]').evaluate((img) => img.decode());
await click("サムネイル目次");
await dialog.getByRole("checkbox").first().check();
await dialog.getByRole("checkbox").nth(3).check();
await dialog.getByLabel("選んだ各ページに").check();
await click("現在のページの後に挿入");
await p.locator(".sheet").getByText("目次", { exact: true }).waitFor();
await p.screenshot({ path: "/tmp/lamina-index.png" });
await click("発表");
const card = p.locator(".present [data-link] img").first();
await card.click();
await p.locator(".present").getByText("元に戻る").click();
await card.click();
await p.keyboard.press("Alt+ArrowLeft");
await p.locator(".present [data-link] img").nth(1).click();
await p.locator(".present").getByText("目次に戻る").click();
await card.waitFor();
await dismiss();
await p.locator(".present").waitFor({ state: "hidden" });
const html = await exportFile("HTML スライド");
const viewer = await browser.newPage();
viewer.setDefaultTimeout(5000);
viewer.on("pageerror", (e) => errors.push(e));
await viewer.setContent(html.toString());
await viewer.locator("#page-1 a img").first().click();
await viewer.waitForFunction(
  () => scrollY === 0 && location.hash === "#page-0",
);
await viewer.locator("a[data-back] .element").click();
await viewer.waitForFunction(() => scrollY === innerHeight);
await viewer.close();
const ppt = await exportFile("PowerPoint（編集可能）");
assert.match(
  strFromU8(unzipSync(ppt)["ppt/slides/slide1.xml"]),
  /jump=lastslideviewed/,
);
await tab("校閲");
await click("コメント");
await dialog.getByLabel("コメント本文").fill("削除するコメント");
await click("投稿");
await dismiss();
await click("配布用コピー");
await p.screenshot({ path: "/tmp/lamina-copy.png" });
await dialog.getByLabel("画像の圧縮").selectOption("800");
const copy = project(await download("コピーを保存"));
await dismiss();
const original = project(await exportFile("Lamina ファイル"));
assert(original.slides.some((s) => s.notes));
assert(original.slides[1].comments.length);
assert(copy.slides.every((s) => !s.notes && !s.comments));
assert(copy.slides[1].items.some((t) => t.value.startsWith("data:image/webp")));
assert(
  original.slides[1].items.some((t) => t.value.startsWith("data:image/png")),
);
await tab("スライドショー");
await click("発表プラン");
await click("5分版");
await p.getByLabel("5枚目 5分").uncheck();
await click("発表に適用");
await tab("挿入");
await click("サムネイル目次");
assert(await dialog.getByRole("checkbox").nth(4).isDisabled());
await dismiss();
await p.locator(".thumb").nth(1).click();
await click("発表");
await p.locator(".present [data-link] img").nth(1).click();
await p.locator(".present").getByText("目次", { exact: true }).waitFor();
await dismiss();
await p.locator(".present").waitFor({ state: "hidden" });
await tab("スライドショー");
await click("自動送りを記録");
await p.locator('.present img[alt="顕微鏡"]').click();
await p.locator(".present").getByText("目次", { exact: true }).waitFor();
await p.locator(".present").getByTitle("記録を保存して終了").click();
await p.locator(".present").waitFor({ state: "hidden" });
const recorded = project(await exportFile("Lamina ファイル"));
assert(recorded.slides[0].timings[0] >= 0.1);

// Reviewing slide 2 on the way back must not replace its forward timing.
await p.clock.install();
await click("自動送りを記録");
await p.locator('.present img[alt="顕微鏡"]').click();
const indexTitle = p.locator(".present").getByText("目次", { exact: true });
await indexTitle.waitFor();
await p.clock.fastForward(5000);
await p.keyboard.press("ArrowRight");
await indexTitle.waitFor({ state: "hidden" });
await p.keyboard.press("ArrowLeft");
await indexTitle.waitFor();
await p.keyboard.press("ArrowLeft");
await p.locator('.present img[alt="顕微鏡"]').waitFor();
await p.locator(".present").getByTitle("記録を保存して終了").click();
await p.locator(".present").waitFor({ state: "hidden" });
const revisited = project(await exportFile("Lamina ファイル"));
assert(revisited.slides[1].timings[0] >= 5);
await click("発表プラン");
await click("全体");
await click("発表に適用");
await click("自動送りを記録");
await p.locator(".recordClock").waitFor();
await p.clock.fastForward(4000);
await p.keyboard.press("ArrowLeft");
await p.locator('.present img[alt="顕微鏡"]').click();
await indexTitle.waitFor();
await p.clock.fastForward(10000);
await p.locator(".present [data-link] img").nth(1).click();
await indexTitle.waitFor({ state: "hidden" });
await p.locator(".present").getByTitle("記録を保存して終了").click();
await p.locator(".present").waitFor({ state: "hidden" });
const linked = project(await exportFile("Lamina ファイル"));
assert(linked.slides[0].timings[0] >= 4);
assert(linked.slides[1].timings[0] >= 10);
await p.locator('input[accept=".pptx"]').setInputFiles({
  name: "actions.pptx",
  mimeType:
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  buffer: ppt,
});
await p.locator(".pptxDialog").waitFor();
await click("新しい資料で開く");
const imported = project(await exportFile("Lamina ファイル"));
assert(
  imported.slides[0].items.some((t) =>
    t.link?.endsWith("jump=lastslideviewed"),
  ),
);
await click("ファイル");
await click("新規作成");
await tab("挿入");
await click("工程図");
await tab("ホーム");
await dismiss();
await p.locator(".sheet .element").filter({ hasText: "試料" }).click();
await p.getByTitle("レイヤー", { exact: true }).click();
await p
  .locator(".layers .row")
  .filter({ hasText: "試料" })
  .getByTitle("非表示")
  .click();
await click("書き出し");
await click("配布用コピー");
const visible = project(await download("コピーを保存")).slides[0].items;
await dismiss();
assert(!visible.some((t) => t.value === "試料"));
const arrows = visible.filter((t) => t.kind === "arrow");
assert.equal(arrows.length, 3);
assert.equal(arrows.filter((t) => !t.from && !t.to).length, 1);
await click("ファイル");
await click("新規作成");
await p.locator('input[accept="image/*"]').setInputFiles("public/icon512.png");
const picture = p.locator(".sheet img");
await picture.waitFor();
const before = await picture.getAttribute("src");
await tab("図の形式");
await click("透明色と色調");
await dialog.locator("canvas").click();
await dialog.getByRole("combobox", { name: "色調" }).selectOption("セピア");
await p.screenshot({ path: "/tmp/lamina-lab.png" });
await click("適用");
const after = await picture.getAttribute("src");
assert.notEqual(after, before);
assert.equal(
  await picture.evaluate(async (img) => {
    await img.decode();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    ctx.drawImage(
      img,
      -Math.floor(img.naturalWidth / 2),
      -Math.floor(img.naturalHeight / 2),
    );
    return ctx.getImageData(0, 0, 1, 1).data[3];
  }),
  0,
);
await p.keyboard.press("Control+z");
assert.equal(await picture.getAttribute("src"), before);
await p.keyboard.press("Control+y");
await p.getByText("保存済み", { exact: true }).waitFor({ state: "attached" });
await p.reload();
assert.equal(await picture.getAttribute("src"), after);
// Alternating single-pixel stripes blend into gray at half resolution.
const stripes = await p.evaluate(() => {
  const canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 480;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 1920, 480);
  ctx.fillStyle = "black";
  for (let x = 0; x < 1920; x += 2) ctx.fillRect(x, 0, 1, 480);
  return canvas.toDataURL().split(",")[1];
});
await click("ファイル");
await click("新規作成");
await p.locator('input[accept="image/*"]').setInputFiles({
  name: "stripes.png",
  mimeType: "image/png",
  buffer: Buffer.from(stripes, "base64"),
});
await picture.waitFor();
await tab("図の形式");
await click("透明色と色調");
await dialog.locator("canvas").click();
await dialog.getByRole("button", { name: "透過を解除" }).waitFor();
const preview = await dialog
  .locator("canvas")
  .evaluate((canvas) => canvas.toDataURL());
await click("適用");
assert.equal(await picture.getAttribute("src"), preview);
assert.deepEqual(errors, []);
await browser.close();
