import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const p = await browser.newPage();
p.setDefaultTimeout(9000);
await p.goto(process.argv[2] || "http://localhost:4173");
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const el = (text) => p.locator(".sheet .element").filter({ hasText: text });
const sheet = p.locator(".sheet");
const dialog = p.locator(".timeline");
const title = "波の干渉と",
  second = "重ね合わせの原理",
  third = "物理学研究室";
const layer = (text) => p.locator(".layers .row").filter({ hasText: text });
await p.getByRole("button", { name: "プロパティ", exact: true }).click();
for (const text of [title, second, third]) {
  await el(text).click();
  await p.getByLabel("アニメーション").selectOption("fade");
}
await el(second).click();
await p.getByTitle("アニメーションの順序").click();
await dialog.getByLabel("開始タイミング").selectOption("after");
await click("完了");
await el(title).click();
await p.keyboard.press("Control+d");
assert.equal(await el(second).locator(".animationOrder").innerText(), "1");
assert.equal(await el(third).locator(".animationOrder").innerText(), "2");
await p.keyboard.press("Control+z");
await p.getByTitle("レイヤー", { exact: true }).click();
await layer(second).getByTitle("非表示").click();
await el(third).click();
await p.getByTitle("アニメーションの順序").click();
await click("順序を上げる");
await click("完了");
await layer(second).getByTitle("表示", { exact: true }).click();
await layer(title).getByTitle("ロック", { exact: true }).click();
await p.keyboard.press("Escape");
await p.evaluate(() => {
  const read = FileReader.prototype.readAsDataURL;
  FileReader.prototype.readAsDataURL = function (blob) {
    window.releaseImage = () => read.call(this, blob);
  };
});
await p.locator('input[accept="image/*"]').setInputFiles("public/icon192.png");
await click("アニメーション");
const list = dialog.locator(".motionList button");
assert.match(await list.nth(0).innerText(), /物理学研究室/);
assert.match(await list.nth(1).innerText(), /重ね合わせの原理/);
assert.ok(await list.nth(2).isDisabled());
await dialog.getByLabel("アニメーション", { exact: true }).selectOption("wipe");
await p.evaluate(() => window.releaseImage());
await sheet.locator('img[src^="data:image/png"]').waitFor();
await click("完了");
assert.equal(await sheet.locator('img[src^="data:image/png"]').count(), 1);
await p.getByText("保存済み", { exact: true }).waitFor({ state: "attached" });
await p.reload();
await sheet.locator('img[src^="data:image/png"]').waitFor();
await browser.close();
console.log(
  "Motion edits keep delayed images, locks, click groups and hidden positions",
);
