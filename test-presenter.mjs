import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
const p = await b.newPage();
p.setDefaultTimeout(12000);
const errors = [];
p.on("pageerror", (e) => {
  console.log(e);
  errors.push(e);
});
await p.goto(process.argv[2] || "http://localhost:4173/");
await p
  .locator(".stage .element")
  .filter({ hasText: "重ね合わせの原理" })
  .click();
await p.keyboard.press("Control+k");
await p.getByRole("button", { name: "この資料", exact: true }).click();
await p.getByLabel("リンク先スライド").selectOption({ index: 1 });
await p.getByRole("button", { name: "適用", exact: true }).click();
await p.locator(".stage .element").filter({ hasText: "波の干渉と" }).click();
await p.getByRole("button", { name: "プロパティ", exact: true }).click();
await p.getByLabel("アニメーション").selectOption("zoom");
const win = p.waitForEvent("popup");
await p.getByTitle("発表者ツール").click();
const consolePage = await win;
await consolePage.waitForSelector(".speakerNotes");
assert.match(await consolePage.locator(".speakerNotes").innerText(), /振幅/);
assert.doesNotMatch(await p.locator(".present").innerText(), /振幅/);
assert.doesNotMatch(await p.locator(".present").innerText(), /波の干渉と/);
await consolePage.keyboard.press("ArrowRight");
await p.locator(".present .zoom").waitFor();
await p.locator(".present [data-link]").click();
await p.locator(".present .zoom").waitFor({ state: "detached" });
assert.doesNotMatch(await p.locator(".present").innerText(), /波の干渉と/);
await consolePage.keyboard.press("ArrowRight");
await p.locator(".present .zoom").waitFor();
await consolePage.screenshot({ path: "/tmp/desk.png" });
await p.keyboard.press("p");
await p.mouse.move(380, 300);
await p.mouse.down();
await p.mouse.move(640, 510, { steps: 8 });
await p.mouse.up();
assert.equal(await p.locator(".ink path").count(), 1);
await p.keyboard.press("e");
assert.equal(await p.locator(".ink path").count(), 0);
await consolePage.keyboard.press("b");
await p.waitForSelector(".blackout");
await consolePage.keyboard.press("b");
await consolePage.getByTitle("進む").click();
await p.waitForSelector('.present :text("本日の内容")');
await p.keyboard.press("g");
await p.locator(".overview button").nth(3).click();
await p.waitForSelector(".present .katex");
await p.keyboard.press("Escape");
await p.waitForSelector(".present", { state: "detached" });
assert.deepEqual(errors, []);
await b.close();
console.log(
  "Presenter notes, reveals, pen, blackout, overview and navigation passed",
);
