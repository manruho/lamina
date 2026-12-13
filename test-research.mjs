import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8, zipSync, strToU8 } from "fflate";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(8000);
const errors = [];
page.on("pageerror", (err) => {
  errors.push(err);
  console.log(err.message);
});
const click = (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
const sheet = page.locator(".sheet");
const dialog = page.locator(".researchDialog");
await page.goto(process.argv[2] || "http://localhost:4173/");
await sheet.waitFor();
await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
await page.context().setOffline(true);
await page.reload();
await click("アウトラインを表示");
await page.locator(".outlineText").nth(2).click();
assert.match(await sheet.textContent(), /研究背景/);
await click("サムネイルを表示");
await page.locator(".thumb").nth(4).click();
assert.equal(await sheet.locator(".errorBar").count(), 7);
await page.screenshot({ path: "/tmp/experiment.png" });
await click("集中モード");
assert.equal(await page.locator(".slides,.props").count(), 0);
await page.keyboard.press("Escape");
await page.locator(".slides").waitFor();
await click("ファイル");
await click("新規作成");
await click("文献・引用");
await click("BibTeX 読み込み");
await dialog.locator("textarea")
  .fill(`@article{one,title={Wave {A}}, author={Doe, Jane and Tanaka, A.},journal={Journal}, year={2024},doi={10.1234/ab}}
@article{copy,title="Duplicate",doi="https://doi.org/10.1234/AB"}
@book{two,title="Wave B",author="Smith, A.",year=2023}`);
await click("取り込む");
await dialog.getByRole("status").waitFor();
assert.equal(await dialog.locator(".refRow").count(), 2);
await page.screenshot({ path: "/tmp/references.png" });
await click("引用");
assert.match(await sheet.textContent(), /Doe.*2024.*10.1234/);
await page.keyboard.press("Escape");
await click("文献・引用");
await click("引用");
await page.keyboard.press("Escape");
await click("文献・引用");
await click("文献を編集");
await dialog.getByLabel("出版年").fill("2025");
await dialog
  .getByLabel("掲載誌・会議名")
  .fill("Journal of Experimental Physics ".repeat(7));
await click("文献を更新");
await click("末尾に参考文献を追加");
assert.match(await sheet.textContent(), /参考文献.*Wave A/);
assert.doesNotMatch(await sheet.textContent(), /Wave B/);
await page.keyboard.press("Control+z");
assert.match(await sheet.textContent(), /2025/);
await click("書き出し");
async function downloadDeck() {
  const saved = page.waitForEvent("download");
  await click("Lamina ファイル");
  const file = await (await saved).path();
  const data = JSON.parse(
    strFromU8(unzipSync(await readFile(file))["presentation.json"]),
  );
  return { file, data };
}
const { file, data } = await downloadDeck();
assert.equal(data.slides[0].items[0].link, "https://doi.org/10.1234/ab");
const citation = data.slides[0].items[0];
assert.ok(citation.h > 40 && citation.y + citation.h <= 696);
const other = data.slides[0].items[1];
assert.ok(
  citation.y + citation.h <= other.y || other.y + other.h <= citation.y,
);
await page.locator('input[accept*=".lamina"]').setInputFiles(file);
await page.getByText("保存済み", { exact: true }).waitFor();
await page.reload();
await click("文献・引用");
assert.equal(await dialog.locator(".refRow").count(), 2);
await dialog.getByLabel("参考文献の範囲").selectOption("all");
await click("末尾に参考文献を追加");
assert.match(await sheet.textContent(), /Wave A.*Wave B/);
await click("数式");
await page.locator(".props textarea").fill("\\frac{");
await page.keyboard.press("Escape");
await click("グラフ");
await page.keyboard.press("Escape");
await click("発表前チェック");
await dialog.getByText("グラフの軸タイトルが未入力です").waitFor();
await dialog.getByLabel("文字サイズ").selectOption("24");
assert.equal(await dialog.getByText("文字サイズが 20 px です").count(), 2);
await dialog.getByLabel("ノートの未入力").check();
assert.equal(await dialog.getByText("発表者ノートが空です").count(), 2);
await page.screenshot({ path: "/tmp/preflight.png" });
await dialog.getByText("数式の LaTeX を確認してください").click();
assert.equal(await page.locator(".props textarea").inputValue(), "\\frac{");
await page.locator(".props textarea").fill("x^2");
await page.keyboard.press("Escape");
await click("発表前チェック");
await dialog.getByText("グラフの軸タイトルが未入力です").waitFor();
assert.equal(
  await dialog.getByText("数式の LaTeX を確認してください").count(),
  0,
);
await dialog.getByText("グラフの軸タイトルが未入力です").click();
await sheet.locator(".selected .chart").waitFor();
await page.keyboard.press("Escape");
await page.locator(".masterLink").click();
await click("作成して編集");
await click("完了");
await click("発表前チェック");
await dialog
  .locator(".issueRow")
  .filter({ hasText: "マスター · 無題のプレゼンテーション" })
  .first()
  .click();
await page.getByLabel("マスター名").waitFor();
assert.equal(await page.locator(".props textarea").inputValue(), "{{title}}");
await click("完了");

// Exercise one edit across tightly stacked, hidden and inherited footnotes.
const original = { ...citation.citation, journal: "Journal" };
function short(id, y) {
  return {
    ...citation,
    id,
    y,
    h: 31,
    citation: original,
    value: citation.value.replace(citation.citation.journal, original.journal),
  };
}
const block = {
  ...citation,
  id: "block",
  kind: "rect",
  value: "",
  citation: undefined,
  link: undefined,
};
const slide = data.slides[0];
const packed = {
  ...data,
  references: [original],
  masters: [{ ...slide, id: "master", name: "共通", items: [short("m", 665)] }],
  slides: [
    {
      ...slide,
      items: [
        { ...block, y: 0, h: 676 - citation.h * 2 },
        short("a", 665),
        short("b", 626),
      ],
    },
    {
      ...slide,
      id: "hidden",
      items: [
        { ...short("c", 665), hidden: true },
        { ...block, x: 0, y: 0, w: data.width, h: 720 },
        short("d", 665),
      ],
    },
    {
      ...slide,
      id: "body",
      masterId: "master",
      items: [{ ...block, y: 580, h: 120 }],
    },
  ],
};
await page.locator('input[accept*=".lamina"]').setInputFiles({
  name: "layout.lamina",
  mimeType: "application/zip",
  buffer: Buffer.from(
    zipSync({ "presentation.json": strToU8(JSON.stringify(packed)) }),
  ),
});
await sheet
  .getByText(/Journal/)
  .first()
  .waitFor();
await click("文献・引用");
await click("文献を編集");
await dialog.getByLabel("掲載誌・会議名").fill(citation.citation.journal);
await click("文献を更新");
await dialog.getByRole("status").waitFor();
await dialog.getByTitle("閉じる").click();
await click("書き出し");
const { data: updated } = await downloadDeck();
const [obstacle, lower, upper] = updated.slides[0].items;
assert.ok(upper.y >= obstacle.h && upper.y + upper.h <= lower.y);
assert.ok(lower.h === citation.h && lower.y + lower.h <= 696);
const hidden = updated.slides[1].items[0];
const foreground = updated.slides[1].items[2];
assert.ok(foreground.h === citation.h && foreground.y + foreground.h <= 696);
assert.ok(
  hidden.hidden && hidden.h === citation.h && hidden.y + hidden.h <= 696,
);
const inherited = updated.masters[0].items[0];
assert.ok(inherited.h === citation.h && inherited.y + inherited.h <= 580);
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "Offline BibTeX, linked citations, bibliography, outline, focus and preflight navigation passed",
);
