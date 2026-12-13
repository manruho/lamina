import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
const p = await b.newPage({
  permissions: ["clipboard-read", "clipboard-write"],
  viewport: { width: 1400, height: 840 },
});
p.setDefaultTimeout(6500);
await p.goto(process.argv[2] || "http://localhost:4173");
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const el = (text) => p.locator(".sheet .element").filter({ hasText: text });
const menu = (name) =>
  p.locator(".cmdRows").getByRole("button", { name }).first().click();
await click("ファイル");
await click("新規作成");
await click("テキスト");
await p.locator(".sheet textarea").fill("1. 前半\n2. 後半");
await p.setViewportSize({ width: 1024, height: 840 });
const scrollRight = p.getByTitle("リボンを右にスクロール");
await scrollRight.click();
await scrollRight.waitFor({ state: "detached" });
assert.equal(await p.locator(".sheet textarea:focus").count(), 1);
await p.getByTitle("リボンを左にスクロール").click();
await p.getByTitle("リボンを左にスクロール").waitFor({ state: "detached" });
await p.locator(".sheet textarea").press("Control+Home");
await p.locator(".sheet textarea").press("End");
await p.locator(".sheet textarea").press("Enter");
assert.match(await p.locator(".sheet textarea").inputValue(), /2\. \n3\. 後半/);
await p.keyboard.press("Escape");
await el("前半").click();
await scrollRight.press("Enter");
await scrollRight.waitFor({ state: "detached" });
assert.ok(
  await p.locator(".rBand :focus").count(),
  "keyboard focus stays in the ribbon",
);
await p.setViewportSize({ width: 1400, height: 840 });
await click("切り取り");
assert.equal(await el("前半").count(), 0);
await p.keyboard.press("Control+v");
await el("前半").waitFor();
await p.evaluate(() => navigator.clipboard.writeText("外部の内容"));
await click("貼り付け");
await p.locator(".sheet textarea").waitFor();
assert.equal(await p.locator(".sheet textarea").inputValue(), "外部の内容");
await p.keyboard.press("Escape");
await click("表");
await p.keyboard.press("Control+a");
await p.locator(".sheet table").click({ button: "right" });
assert.equal(await p.locator(".cmdRows").getByText("データ編集").count(), 0);
await p.keyboard.press("Escape");
await click("スライドを追加");
await p.locator(".thumb").first().click({ button: "right" });
await menu("スライドを非表示");
await p.locator(".thumb").last().click({ button: "right" });
await menu("スライドの削除");
await click("発表");
await p.locator(".toast").filter({ hasText: "発表できる" }).waitFor();
assert.equal(await p.locator(".present").count(), 0);
await click("ファイル");
await click("新規作成");
await p.getByRole("tab", { name: "デザイン", exact: true }).click();
await p.getByLabel("スライドの背景", { exact: true }).fill("#00ff00");
await p.getByRole("tab", { name: "ホーム", exact: true }).click();
await click("テキスト");
await p.locator(".sheet textarea").fill("明るい背景");
await p.keyboard.press("Escape");
assert.equal(
  await el("明るい背景").evaluate((node) => node.style.color),
  "rgb(16, 33, 66)",
);
await click("テンプレート");
await click("データ解析");
await click("全5枚で新規作成");
await p.evaluate(() => navigator.clipboard.writeText("暗い背景"));
await p.keyboard.press("Control+v");
assert.equal(
  await el("暗い背景").evaluate((node) => node.style.color),
  "rgb(255, 255, 255)",
);
await click("ファイル");
await click("スライドマスター");
await click("作成して編集");
await p.evaluate(() => navigator.clipboard.writeText("共通の注記"));
await p.keyboard.press("Control+v");
assert.equal(
  await el("共通の注記").evaluate((node) => node.style.color),
  "rgb(255, 255, 255)",
);
await click("完了");
await p.locator(".thumb").nth(2).click();
await p.evaluate(() => navigator.clipboard.writeText("グラフの注記"));
await p.keyboard.press("Control+v");
assert.equal(
  await el("グラフの注記").evaluate((node) => node.style.color),
  "rgb(7, 30, 50)",
);
await click("ファイル");
await click("新規作成");
await click("図形");
await click("四角形");
const x = p.getByLabel("X", { exact: true });
if (!(await x.isVisible())) await click("プロパティ");
await x.fill("80");
await p.getByLabel("塗りの不透明度").fill("0.5");
await p.locator(".sheet .element").first().click();
await p.evaluate(() => navigator.clipboard.writeText("半透明の背景"));
await p.keyboard.press("Control+v");
assert.equal(
  await el("半透明の背景").evaluate((node) => node.style.color),
  "rgb(16, 33, 66)",
);
await b.close();
console.log(
  "Numbered lists, cut and paste, external clipboard, multi-selection and hidden pages passed",
);
