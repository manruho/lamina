import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(8000);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e);
  console.log(e.message);
});
await p.goto(process.argv[2] || "http://localhost:4173");
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const tab = (name) => p.getByRole("tab", { name, exact: true }).click();
const band = p.locator(".rBand");
const canvas = p.locator(".sheet");
const text = (v) => canvas.locator(".element").filter({ hasText: v });
const title = (n) => p.getByTitle(n, { exact: true }).click();
const menu = (v) =>
  p.locator(".cmdRows").getByRole("button", { name: v }).first().click();
await p.locator(".stage").waitFor();
assert.equal(await p.locator(".props").count(), 0);
assert.ok(await band.getByLabel("フォント", { exact: true }).isVisible());
await p.screenshot({ path: "/tmp/home.png" });
await click("操作を検索");
await p.getByPlaceholder("操作を検索").waitFor();
await p.keyboard.press("Escape");
await click("レイヤー");
await click("プロパティ");
await p.getByLabel("用紙サイズ").waitFor();
await click("プロパティ");
assert.equal(await p.locator(".props").count(), 0);
await click("レイアウト");
await p.screenshot({ path: "/tmp/layout-menu.png" });
await click("2列");
assert.equal(await p.locator(".thumb").count(), 7);
assert.ok((await canvas.locator(".element").count()) > 1);
await title("元に戻す");
assert.equal(await p.locator(".thumb").count(), 6);
const count = await canvas.locator(".element").count();
const box = await text("波の干渉と").boundingBox();
await p.keyboard.down("Control");
await p.mouse.move(box.x + 15, box.y + 10);
await p.mouse.down();
await p.mouse.move(box.x + 55, box.y + 50, { steps: 8 });
await p.mouse.up();
await p.keyboard.up("Control");
assert.equal(await canvas.locator(".element").count(), count + 1);
await p.keyboard.press("Control+z");
assert.equal(await canvas.locator(".element").count(), count);
await tab("挿入");
await p.screenshot({ path: "/tmp/rinsert.png" });
await title("3行 × 4列の表");
assert.equal(await canvas.locator("td").count(), 12);
await title("元に戻す");
await tab("デザイン");
await p.screenshot({ path: "/tmp/design.png" });
await tab("ホーム");
await text("波の干渉と").click();
await band.getByLabel("フォント", { exact: true }).selectOption("Georgia");
await band.getByLabel("フォントサイズ").fill("55");
await click("書式コピー");
await text("波動現象の理論").click();
assert.equal(
  await text("波動現象の理論").evaluate((e) => e.style.fontSize),
  "55px",
);
assert.equal(
  await text("波動現象の理論").evaluate((e) => e.style.fontFamily),
  "Georgia",
);
await text("波動現象の理論").click({ button: "right" });
await p.screenshot({ path: "/tmp/context.png" });
await menu("複製");
assert.equal(await text("波動現象の理論").count(), 2);
await title("元に戻す");
await p.keyboard.press("Control+/");
await p.getByPlaceholder("操作を検索").fill("ルーラー");
await p.keyboard.press("Enter");
await p.locator(".measurement.x").waitFor();
await click("テキスト");
await canvas.locator("textarea").fill("測定\n解析\n結果");
await p.keyboard.press("Escape");
await text("測定").click();
await band.getByTitle("段落番号").click();
assert.match(await text("測定").innerText(), /3\. 結果/);
await p.keyboard.press("F2");
await canvas.locator("textarea").press("Control+End");
await canvas.locator("textarea").press("Enter");
assert.match(await canvas.locator("textarea").inputValue(), /4\. $/);
await canvas.locator("textarea").press("Enter");
assert.doesNotMatch(await canvas.locator("textarea").inputValue(), /4\. $/);
await p.keyboard.press("Escape");
await text("測定").click();
await p.keyboard.press("Control+k");
await click("この資料");
await p.getByLabel("リンク先スライド").selectOption({ index: 4 });
await click("適用");
await tab("画面切り替え");
await band.getByText("ワイプ").click();
await click("すべてに適用");
await p.locator(".thumb").nth(1).click({ button: "right" });
await menu("スライドを非表示");
assert.equal(await p.locator(".thumb.skipped").count(), 1);
await tab("スライドショー");
await click("最初から");
await p.locator(".present .transitionSheet.wipe").waitFor();
await p.locator(".present [data-link]").click();
await p.locator(".present .equation .katex").waitFor();
await p.keyboard.press("Home");
await p.keyboard.press("ArrowRight");
await p
  .locator(".present")
  .getByText("研究背景と目的", { exact: true })
  .waitFor();
await p.keyboard.press("Escape");
await p.locator(".present").waitFor({ state: "detached" });
await p.reload();
await p.locator(".thumb.skipped").waitFor();
assert.deepEqual(errors, []);
await b.close();
console.log(
  "Ribbon, table grid, format painter, menus, commands, lists, transitions, hidden slides and navigation passed",
);
