import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
const ctx = await b.newContext({
  permissions: ["clipboard-read", "clipboard-write"],
});
const p = await ctx.newPage();
p.setDefaultTimeout(10000);
await p.goto(process.argv[2] || "http://localhost:4173");
await p.waitForSelector(".stage .element");
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
await p.keyboard.press("Control+f");
await p.getByPlaceholder("検索", { exact: true }).fill("物理学研究室");
await p.getByPlaceholder("置換後の文字列").fill("材料研究室");
await click("すべて置換");
await p.keyboard.press("Escape");
assert.match(await p.locator(".sheet").innerText(), /材料研究室/);
await p.keyboard.press("Control+z");
assert.match(await p.locator(".sheet").innerText(), /物理学研究室/);
await p.locator(".sheet .element").filter({ hasText: "物理学研究室" }).click();
await p.keyboard.press("Control+c");
await p.keyboard.press("Control+m");
await p.keyboard.press("Control+v");
await p
  .locator(".sheet .element")
  .filter({ hasText: "物理学研究室" })
  .waitFor();
await p.keyboard.press("Escape");
await p.keyboard.press("Control+c");
await p.keyboard.press("Control+v");
assert.equal(await p.locator(".thumb").count(), 8);
await p.evaluate(() => navigator.clipboard.writeText("名前\t値\nX\t-34.7"));
await p.keyboard.press("Control+v");
await p.locator(".stage td").filter({ hasText: "-34.7" }).waitFor();
await p.evaluate(() => navigator.clipboard.writeText("Price: $20 or $50"));
await p.keyboard.press("Control+v");
await p
  .locator(".stage .element")
  .filter({ hasText: "Price: $20 or $50" })
  .waitFor();
await p.reload();
await p.locator(".stage").waitFor();
await b.close();
console.log(
  "Search and replace, undo, clipboard, spreadsheet ranges and literal prices passed",
);
