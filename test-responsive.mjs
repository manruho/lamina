import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
for (const width of [320, 390, 640, 768, 1024, 1366]) {
  const p = await b.newPage({ viewport: { width, height: 820 } });
  await p.goto(process.argv[2] || "http://localhost:4173");
  await p.waitForSelector(".stage");
  await p.waitForTimeout(300);
  const metrics = await p.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        "main,header,nav,footer,.workspace,.props,.stage",
      ),
    ).map((e) => [e.tagName, e.scrollWidth, e.clientWidth]),
  );
  assert.ok(
    metrics.every(([, s, c]) => s <= c + 2),
    "workspace fits the screen",
  );
  console.log(
    width,
    metrics.filter(([, s, c]) => s > c + 2),
  );
  if (width === 390) {
    await p.screenshot({ path: "/tmp/mobile-lamina.png" });
    await p.getByTitle("リボンを右にスクロール").click();
    await p.getByTitle("リボンを左にスクロール").waitFor();
    await p.getByRole("tab", { name: "挿入" }).click();
    await p.getByRole("tab", { name: "ホーム" }).click();
    assert.equal(await p.locator(".rBand").evaluate((el) => el.scrollLeft), 0);
  }
  await p.getByTitle("アウトラインを表示").click();
  await p.locator(".outlineText").nth(2).click();
  assert.match(await p.locator(".sheet").textContent(), /研究背景/);
  await p.getByTitle("サムネイルを表示").click();
  await p.getByRole("button", { name: "数式", exact: true }).click();
  await p.locator(".props textarea").fill("x^2");
  await p.evaluate(() => document.fonts.ready.then(() => true));
  await p.locator(".sheet .katex").waitFor();
  if (width === 390) await p.screenshot({ path: "/tmp/mobile-formula.png" });
  const bounds = await p.locator(".sheet").boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width);
  await p.getByRole("tab", { name: "デザイン", exact: true }).click();
  await p
    .getByRole("button", { name: "テンプレート", exact: true })
    .first()
    .click();
  const gallery = p.locator(".gallery");
  await gallery
    .getByRole("button", { name: "研究室ミーティング", exact: true })
    .click();
  assert.ok(
    await gallery.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  if (width === 390) await p.screenshot({ path: "/tmp/gallery-phone.png" });
  await gallery
    .getByRole("button", { name: "今週の進捗", exact: true })
    .click();
  await p.locator(".sheet").getByText("完了", { exact: true }).waitFor();
  await p.getByRole("tab", { name: "研究", exact: true }).click();
  for (const [action, container] of [
    ["コード", ".props"],
    ["シミュレーション", ".simEditor"],
  ]) {
    await p.getByRole("button", { name: action, exact: true }).first().click();
    const panel = p.locator(container);
    await panel.locator(".sourceEditor textarea").waitFor();
    if (action === "コード") {
      for (const button of ["パネルを広げる", "パネルを縮める"]) {
        await p.waitForFunction(
          () => {
            const sheet = document
              .querySelector(".sheet")
              .getBoundingClientRect();
            const panel = document
              .querySelector(".props")
              .getBoundingClientRect();
            return (
              sheet.right <= panel.left + 1 || sheet.bottom <= panel.top + 1
            );
          },
          undefined,
          { timeout: 3000 },
        );
        await panel.getByTitle(button).click();
      }
    }
    if (action === "シミュレーション") {
      await panel.getByRole("slider").first().waitFor();
      const button = await panel
        .getByRole("button", { name: "挿入", exact: true })
        .boundingBox();
      assert.ok(button.y + button.height <= 820);
    }
    assert.ok(
      await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      width + " " + action,
    );
    if (width === 390)
      await p.screenshot({
        path: "/tmp/mobile-" + (action === "コード" ? "code" : "sim") + ".png",
      });
  }
  await p.close();
}
await b.close();
