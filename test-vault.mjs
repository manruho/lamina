import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1300, height: 840 } });
const p = await ctx.newPage();
const url = process.argv[2] || "http://localhost:4173/";
ctx.setDefaultTimeout(10000);
const ready = async (page) =>
  page.getByText("保存済み", { exact: true }).waitFor({ state: "attached" });
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
await p.goto(url);
await ready(p);
await p.getByLabel("資料名").fill("波動解析");
await ready(p);
await click("ファイル");
await click("変更履歴");
await p.getByPlaceholder("この版の名前").fill("発表前");
await click("現在の版を保存");
await p.locator(".versionList").getByText("発表前").waitFor();
await p.screenshot({ path: "/tmp/history-view.png" });
await p.keyboard.press("Escape");
const reader = await ctx.newPage();
await reader.goto(url);
await ready(reader);
await reader.close();
await p.getByLabel("資料名").fill("追記");
await ready(p);
assert.equal(await p.getByLabel("資料名").inputValue(), "追記");
const other = await ctx.newPage();
await other.goto(url);
await ready(other);
assert.equal(await other.getByLabel("資料名").inputValue(), "追記");
await other.getByLabel("資料名").fill("別タブでの変更");
await ready(other);
await p.getByLabel("資料名").fill("編集中");
await p
  .getByText("別のタブで変更されたため、競合コピーに保存しました")
  .waitFor();
await ready(p);
await p.getByTitle("ライブラリ").click();
await p.locator(".openDeck").first().waitFor();
assert.equal(await p.locator(".openDeck").count(), 2);
await p.screenshot({ path: "/tmp/library-view.png" });
await p.getByPlaceholder("タイトル・本文・ノートを検索").fill("別タブ");
assert.equal(await p.locator(".openDeck").count(), 1);
await p.locator(".openDeck").first().click();
await click("ファイル");
await click("変更履歴");
await p.locator(".versionList").getByText("発表前").click();
await click("コピーとして復元");
await ready(p);
assert.equal(await p.getByLabel("資料名").inputValue(), "波動解析（復元）");
await p.getByTitle("ライブラリ").click();
await p.locator(".openDeck").first().waitFor();
assert.equal(await p.locator(".openDeck").count(), 3);
await b.close();
console.log(
  "Named versions, multi-tab conflict forks, library search and restore passed",
);
