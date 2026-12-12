import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch(),
  p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e));
await p.goto(process.argv[2] || "http://localhost:4173");
p.setDefaultTimeout(6000);
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
await click("ファイル");
await click("新規作成");
await p.getByRole("tab", { name: "挿入" }).click();
await click("工程図");
await p.keyboard.press("Escape");
const node = p.locator(".sheet .element").filter({ hasText: "前処理" });
const start = await node.boundingBox();
const x = start.x + start.width / 2,
  y = start.y + start.height / 2;
await p.mouse.move(x, y);
await p.mouse.down();
await p.mouse.move(x - 22, y - 30, { steps: 5 });
await p.mouse.move(x + 2, y + 2, { steps: 5 });
const markers = p.locator(".gap-x span");
assert.deepEqual(await markers.allTextContents(), ["94", "94"]);
await p.screenshot({ path: "/tmp/equalgap.png" });
await p.mouse.up();
assert.equal(await markers.count(), 0);
const final = await node.boundingBox();
assert.ok(
  Math.abs(final.x - start.x) < 0.1 && Math.abs(final.y - start.y) < 0.1,
);
await p.keyboard.down("Alt");
await p.mouse.move(x, y);
await p.mouse.down();
await p.mouse.move(x - 24, y - 30, { steps: 4 });
await p.mouse.move(x + 3, y + 2, { steps: 4 });
assert.equal(await markers.count(), 0);
await p.mouse.up();
await p.keyboard.up("Alt");
assert.ok((await node.boundingBox()).x - start.x > 2);
assert.deepEqual(errors, []);
await b.close();
console.log("Equal-gap guides, alignment and Alt bypass passed");
