import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const p = await browser.newPage();
p.setDefaultTimeout(9000);
const errors = [];
p.on("pageerror", (e) => errors.push(e));
await p.goto(process.argv[2] || "http://localhost:4173");
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const el = (text) => p.locator(".sheet .element").filter({ hasText: text });
const dialog = p.locator(".timeline");
const field = (name) => dialog.getByLabel(name, { exact: true });
const pick = async (text, effect) => {
  await dialog.locator(".motionTarget").filter({ hasText: text }).click();
  await field("アニメーション").selectOption(effect);
};
await el("波の干渉と").click();
await p.getByRole("button", { name: "プロパティ", exact: true }).click();
await p.getByTitle("アニメーションの順序").click();
await pick("波の干渉と", "wipe");
await pick("重ね合わせの原理", "rise");
await click("順序を上げる");
await pick("波の干渉と", "wipe");
await field("開始タイミング").selectOption("after");
await field("遅延").press("ArrowRight");
await pick("波動現象の理論", "drop");
await field("開始タイミング").selectOption("with");
await pick("物理学研究室", "fade");
await field("動作").selectOption("out");
await p.screenshot({ path: "/tmp/lamina-motion.png" });
await click("プレビュー");
await dialog.locator(".playhead").waitFor();
await click("停止");
await click("完了");
assert.equal(
  await el("波の干渉と").locator(".animationOrder").textContent(),
  "1",
);
assert.equal(
  await el("物理学研究室").locator(".animationOrder").textContent(),
  "2",
);
await p.getByText("保存済み", { exact: true }).waitFor({ state: "attached" });
await p.reload();
await el("波の干渉と").locator(".animationOrder").waitFor();
assert.equal(await p.locator(".sheet .animationOrder").count(), 4);
await click("発表");
const stage = p.locator(".present");
await stage.waitFor();
assert.doesNotMatch(await stage.innerText(), /波の干渉と/);
assert.match(await stage.innerText(), /物理学研究室/);
await p.keyboard.press("ArrowRight");
await stage.locator(".rise").waitFor();
assert.equal(
  await stage.locator(".rise").evaluate((e) => e.style.animationDelay),
  "0s",
);
for (const name of ["wipe", "drop"]) {
  assert.equal(
    await stage.locator("." + name).evaluate((e) => e.style.animationDelay),
    "0.5s",
  );
}
await p.keyboard.press("ArrowRight");
await stage.locator(".leaving").waitFor({ state: "attached" });
await p.waitForFunction(
  () =>
    getComputedStyle(document.querySelector(".present .leaving")).opacity ===
    "0",
);
await p.keyboard.press("ArrowLeft");
assert.equal(await stage.locator(".leaving").count(), 0);
assert.match(await stage.innerText(), /物理学研究室/);
await p.keyboard.press("ArrowLeft");
assert.doesNotMatch(await stage.innerText(), /波の干渉と/);
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "Timing, simultaneous and sequential reveals, exits, preview and reverse navigation passed",
);
