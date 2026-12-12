import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--no-sandbox"] });
const p = await b.newPage();
await p.addInitScript(() => {
  window.showDirectoryPicker = async () => navigator.storage.getDirectory();
  window.showSaveFilePicker = async () =>
    (await navigator.storage.getDirectory()).getFileHandle("test.lamina", {
      create: true,
    });
});
await p.goto("http://localhost:4173/");
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
await click("ファイル");
await click("同期フォルダを使う");
await click("自動バックアップを有効化");
await p.getByTitle("バックアップ済み").waitFor({ timeout: 20000 });
const files = await p.evaluate(async () => {
  const list = [];
  for await (const [name, f] of await navigator.storage.getDirectory())
    list.push([name, (await f.getFile()).size]);
  return list;
});

assert.equal(files.length, 1);
assert.ok(files[0][1] > 1000);
await p.keyboard.press("Control+s");
await p.getByText("ファイルに保存しました").waitFor();
await p.evaluate(async () => {
  const f = await window.showSaveFilePicker();
  const w = await f.createWritable();
  await w.write("external");
  await w.close();
});
await p.keyboard.press("Control+s");
await p.getByText("ファイルが更新されています").waitFor();
assert.equal(
  await p.evaluate(async () =>
    (await (await window.showSaveFilePicker()).getFile()).text(),
  ),
  "external",
);
await b.close();
console.log("Backup and conflict passed");
