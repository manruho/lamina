import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";
const browser = await chromium.launch();
const p = await browser.newPage();
p.setDefaultTimeout(6000);
await p.goto(process.argv[2] || "http://localhost:4173");
await p.locator(".stage").waitFor();
const click = (title) => p.getByTitle(title, { exact: true }).click();
await click("スライド一覧");
const cards = p.locator(".sortPage");
const titles = () => cards.locator(".mini").allTextContents();
const original = await titles();
await cards.nth(2).click({ modifiers: ["Shift"] });
await p.getByTitle("後ろに移動").focus();
await p.keyboard.press("Enter");
await p.keyboard.press("Enter");
assert.deepEqual(await titles(), [
  original[3],
  original[4],
  ...original.slice(0, 3),
  original[5],
]);
await click("前に移動");
assert.deepEqual(await titles(), [
  original[3],
  ...original.slice(0, 3),
  ...original.slice(4),
]);
await click("選択したスライドを複製");
assert.equal(await cards.count(), 9);
const waiting = p.waitForEvent("download");
await click("選択したスライドを保存");
const d = await waiting;
const data = JSON.parse(
  strFromU8(unzipSync(await readFile(await d.path()))["presentation.json"]),
);
assert.equal(data.slides.length, 3);
await click("選択したスライドを削除");
await p.keyboard.press("Control+z");
assert.equal(await cards.count(), 9);
await p.keyboard.press("Control+y");
assert.equal(await cards.count(), 6);
await cards.first().dragTo(cards.nth(3), { targetPosition: { x: 12, y: 10 } });
assert.equal((await titles())[2], original[3]);
await click("すべて選択");
assert.ok(await p.getByTitle("選択したスライドを削除").isDisabled());
await cards.first().click();
await click("3 枚目を選択");
await p.screenshot({ path: "/tmp/sorter.png" });
await p.setViewportSize({ width: 320, height: 730 });
await p.screenshot({ path: "/tmp/sort-small.png" });
assert.ok(
  await p.locator(".sorter").evaluate((el) => el.scrollWidth <= el.clientWidth),
);
await p.getByText("完了", { exact: true }).click();
await p.reload();
await p.locator(".stage").waitFor();
assert.equal(
  (await p.locator(".thumb .mini").allTextContents())[2],
  original[3],
);
await browser.close();
console.log(
  "Slide sorting, batch edits, subset download, undo and reload passed",
);
