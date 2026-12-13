import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
const p = await b.newPage({ hasTouch: true });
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
const controls = p.locator(".present .controls");
const previous = controls.getByTitle("前のスライド");
const next = controls.getByTitle("次のスライド");
const laser = controls.getByTitle("レーザーポインター (L)");
assert.ok(await previous.isDisabled());
await laser.click();
const screen = p.locator(".slideViewport .screen");
const dot = screen.locator(".redDot");
const slide = await screen.boundingBox();
assert.ok(
  slide.y + slide.height <= (await controls.boundingBox()).y + 1,
  "slides with links stay clear of the toolbar",
);
assert.ok(Math.abs(slide.width / slide.height - 16 / 9) < 0.01);
const x = Math.round(slide.x + slide.width * 0.6);
const y = Math.round(slide.y + slide.height * 0.45);
await p.mouse.click(x, y);
await dot.waitFor();
const spot = await dot.boundingBox();
assert.ok(Math.abs(spot.x + spot.width / 2 - x) < 1);
assert.ok(Math.abs(spot.y + spot.height / 2 - y) < 1);
await laser.hover();
await dot.waitFor({ state: "hidden" });
await p.touchscreen.tap(x, y);
await dot.waitFor({ state: "hidden" });
assert.equal(await screen.locator(".ink path").count(), 0);
assert.match(await controls.innerText(), /1 \/ .*段階 0/s);
const preview = await consolePage
  .locator(".deskGrid .screen")
  .first()
  .boundingBox();
await consolePage.mouse.move(
  preview.x + preview.width / 4,
  preview.y + preview.height / 2,
);
await dot.waitFor();
const projected = await dot.boundingBox();
assert.ok(
  Math.abs(projected.x + projected.width / 2 - slide.x - slide.width / 4) < 3,
);
assert.ok(
  Math.abs(projected.y + projected.height / 2 - slide.y - slide.height / 2) < 3,
);
await consolePage.keyboard.press("l");
await dot.waitFor({ state: "detached" });
await controls.getByTitle("その他の操作").click();
await controls.getByTitle("暗転 (B)").waitFor();
await p.keyboard.press("Escape");
await next.click();
await screen.getByText("本日の内容").waitFor();
await previous.click();
await screen.getByText(/波の干渉と/).waitFor();
await laser.click();
await p.mouse.move(x, y);
await dot.waitFor();
await p.screenshot({ path: "/tmp/lamina-laser.png", animations: "disabled" });
const barOpacity = () =>
  controls.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((animation) => animation.finished));
    return Number(getComputedStyle(el).opacity);
  });
assert.ok((await barOpacity()) < 0.35);
await laser.hover();
await p.screenshot({ path: "/tmp/lamina-toolbar.png", animations: "disabled" });
assert.equal(await barOpacity(), 1);
await laser.click();
await p.keyboard.press("Home");
await consolePage.keyboard.press("ArrowRight");
await p.locator(".present .zoom").waitFor();
await p.locator(".present [data-link]").click();
await p.locator(".present .zoom").waitFor({ state: "detached" });
assert.doesNotMatch(await p.locator(".present").innerText(), /波の干渉と/);
await consolePage.keyboard.press("ArrowRight");
await p.locator(".present .zoom").waitFor();
await consolePage.screenshot({ path: "/tmp/desk.png", animations: "disabled" });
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
assert.ok(
  (await barOpacity()) > 0,
  "touch controls remain visible during blackout",
);
await consolePage.getByTitle("レーザーポインター (L)").click();
assert.ok(await p.locator(".blackout").isVisible());
await consolePage.keyboard.press("w");
await p.keyboard.press("p");
assert.ok(await p.locator(".blackout").isVisible());
await consolePage.keyboard.press("w");
await consolePage.getByTitle("進む").click();
await p.waitForSelector('.present :text("本日の内容")');
await controls.getByTitle("スライド一覧 (G)").click();
await p.screenshot({
  path: "/tmp/lamina-overview.png",
  animations: "disabled",
});
await p.locator(".overview > button").nth(3).click();
await p.waitForSelector(".present .katex");
await p.keyboard.press("p");
await previous.click();
await p.mouse.move(200, 150);
await p.screenshot({ path: "/tmp/lamina-light.png", animations: "disabled" });
assert.ok((await barOpacity()) < 0.35);
await p.keyboard.press("Escape");
await p.waitForSelector(".present", { state: "detached" });
await p.locator(".thumb").nth(1).click();
await p.getByRole("tab", { name: "スライドショー" }).click();
await p.getByRole("button", { name: "自動送り", exact: true }).click();
await p.getByLabel("自動送りの間隔（秒）").fill("60");
await p.getByRole("button", { name: "このページに適用" }).click();
await p.setViewportSize({ width: 320, height: 640 });
await p.keyboard.press("F5");
await controls.waitFor();
const bar = await controls.boundingBox();
assert.ok(bar.x >= 0 && bar.x + bar.width >= 304 && bar.x + bar.width <= 320);
assert.ok(bar.y + bar.height >= 624 && bar.y + bar.height <= 640);
await next.tap();
await screen.getByText("本日の内容").waitFor();
await controls.getByTitle("自動送りを一時停止 (S)").waitFor();
await controls.getByTitle("ペン (P)").tap();
const beforeInk = await screen.boundingBox();
await p.mouse.move(80, beforeInk.y + 60);
await p.mouse.down();
await controls.getByTitle("書き込みをスライドに保存").waitFor();
assert.deepEqual(await screen.boundingBox(), beforeInk);
await p.mouse.up();
await controls.getByTitle("スライドショーの終了").tap();
await p.waitForSelector(".present", { state: "detached" });
assert.deepEqual(errors, []);
await b.close();
console.log(
  "Presenter notes, reveals, laser, pen, blackout, overview and navigation passed",
);
