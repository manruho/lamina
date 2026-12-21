import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(15000);
  await page.goto(process.argv[2] ?? "http://localhost:4173");
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  const tab = (name) => page.getByRole("tab", { name, exact: true });
  const pop = page.locator(".rFlyout:popover-open");
  await tab("ホーム").press("ArrowRight");
  assert.equal(await tab("挿入").getAttribute("aria-selected"), "true");
  await tab("挿入").press("ArrowLeft");
  await page.keyboard.press("Control+F1");
  assert.equal(await page.locator(".rBand").isVisible(), false);
  await page.keyboard.press("Control+F1");
  const title = page
    .locator(".sheet .element")
    .filter({ hasText: "波の干渉と" })
    .first();
  await title.click();
  await button("文字サイズの一覧").click();
  await pop.getByText("48", { exact: true }).click();
  assert.equal(await title.evaluate((e) => e.style.fontSize), "48px");
  await button("文字色の一覧").click();
  await pop.getByRole("button", { name: "#ff0000", exact: true }).click();
  assert.equal(await title.evaluate((e) => e.style.color), "rgb(255, 0, 0)");
  await button("文字の間隔").click();
  await pop.getByText("広く", { exact: true }).click();
  assert.equal(await title.evaluate((e) => e.style.letterSpacing), "1px");
  await button("段落の詳細設定").click();
  await pop.getByLabel("行間（倍）").fill("1.65");
  await pop.getByText("閉じる").click();
  assert.equal(await title.evaluate((e) => e.style.lineHeight), "1.65");
  await button("フォントの詳細設定").click();
  await pop.getByLabel("斜体").check();
  await page.keyboard.press("Escape");
  assert.equal(await title.evaluate((e) => e.style.fontStyle), "italic");
  await title.click();
  await page.keyboard.press("Control+e");
  assert.equal(await title.evaluate((e) => e.style.textAlign), "center");
  await page.keyboard.press("Control+Shift+Period");
  assert.equal(await title.evaluate((e) => e.style.fontSize), "50px");
  await page.getByTitle("三角形を挿入", { exact: true }).click();
  await page.getByTitle("オレンジの図形スタイル").click();
  await button("影").click();
  assert.equal(await button("影").getAttribute("aria-pressed"), "true");
  assert.deepEqual(errors, []);
  console.log("Ribbon controls OK");
} finally {
  await browser.close();
}
