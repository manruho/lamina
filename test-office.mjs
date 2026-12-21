import { chromium } from "playwright";
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", (err) => {
    console.error(err);
    errors.push(err);
  });
  await page.goto(process.argv[2] ?? "http://localhost:4173/");
  const tab = (name) => page.getByRole("tab", { name, exact: true }).click();
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await tab("表示");
  await click("アウトライン");
  await dialog
    .getByRole("textbox", { name: "タイトル", exact: true })
    .first()
    .fill("編集したタイトル");
  await dialog.getByLabel("発表者ノート").fill("発表用メモ");
  await page.locator(".outlinePages button").nth(1).click();
  await page.locator(".outlinePages button").first().click();
  assert.equal(
    await dialog.getByLabel("発表者ノート").inputValue(),
    "発表用メモ",
  );
  await click("適用");
  await page
    .locator(".sheet")
    .getByText("編集したタイトル", { exact: true })
    .waitFor();
  const thumbs = page.locator(".thumb");
  const before = await thumbs.count();
  await click("アウトライン");
  await click("次にページを追加");
  await click("ページを上へ");
  await dialog
    .getByRole("textbox", { name: "タイトル", exact: true })
    .fill("冒頭の追加ページ");
  await click("適用");
  assert.equal(await thumbs.count(), before + 1);
  await page
    .locator(".sheet")
    .getByText("冒頭の追加ページ", { exact: true })
    .waitFor();
  await page.keyboard.press("Control+z");
  await page
    .locator(".sheet")
    .getByText("編集したタイトル", { exact: true })
    .waitFor();
  assert.equal(await thumbs.count(), before);
  await tab("挿入");
  await click("図解の作成");
  await dialog.getByLabel("図解の項目").fill("準備段階\n実行段階\n確認段階");
  for (const name of [
    "ステップ",
    "階段",
    "カード一覧",
    "タイムライン",
    "縦リスト",
    "ピラミッド",
  ]) {
    await click(name);
    assert.equal(
      await dialog.locator(".element").filter({ hasText: "段階" }).count(),
      3,
    );
  }
  await dialog.getByLabel("クリックごとに表示").check();
  await dialog.getByRole("button", { name: "挿入", exact: true }).click();
  await tab("デザイン");
  await click("色の置換");
  await dialog.getByLabel("#275bed").click();
  await dialog.locator("input[type=color]").fill("#cc3344");
  await click("置換する");
  await tab("ホーム");
  await click("表");
  await click("データを編集");
  const cell = (i, j) => page.getByLabel(i + "行 " + j + "列", { exact: true });
  await cell(2, 2).fill("テスト値");
  await click("行を複製");
  assert.equal(await cell(3, 2).inputValue(), "テスト値");
  await click("列を複製");
  await click("列を左へ");
  await click("行を上へ");
  assert.equal(await cell(2, 2).inputValue(), "テスト値");
  await click("適用");
  await click("書き出し");
  const pending = page.waitForEvent("download", { timeout: 40000 });
  await click("PowerPoint（編集可能）");
  const zip = unzipSync(await readFile(await (await pending).path()));
  const xml = strFromU8(zip["ppt/slides/slide1.xml"]);
  for (const re of [/テスト値/, /編集したタイトル/, /準備段階/, /CC3344/i])
    assert.match(xml, re);
  assert.match(strFromU8(zip["ppt/notesSlides/notesSlide1.xml"]), /発表用メモ/);
  assert.deepEqual(errors, []);
  console.log("Office tools OK");
} finally {
  await browser.close();
}
