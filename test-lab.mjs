import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync, zipSync, strToU8 } from "fflate";
import assert from "node:assert/strict";

const browser = await chromium.launch();
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  serviceWorkers: "block",
});
p.setDefaultTimeout(10000);
const errors = [];
p.on("pageerror", (err) => {
  errors.push(err);
  console.log(err);
});
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const tab = (name) => p.getByRole("tab", { name, exact: true }).click();
const research = async (name) => {
  await tab("研究");
  await click(name);
};
const escape = () => p.keyboard.press("Escape");
const sheet = p.locator(".sheet");
const dialog = p.getByRole("dialog");
async function empty() {
  await click("ファイル");
  await click("新規作成");
}
async function file(name) {
  const event = p.waitForEvent("download");
  await click(name);
  return readFile(await (await event).path());
}
async function save() {
  await click("書き出し");
  return file("Lamina ファイル");
}
function unpack(data) {
  return JSON.parse(strFromU8(unzipSync(data)["presentation.json"]));
}
async function open(buffer) {
  await p.locator('input[accept*=".lamina"]').setInputFiles({
    name: "test.lamina",
    mimeType: "application/zip",
    buffer,
  });
}
async function selectRegion() {
  const picker = dialog.locator(".regionPicker img");
  await picker.evaluate((img) => img.decode());
  const r = await picker.boundingBox();
  await p.mouse.move(r.x + r.width * 0.15, r.y + r.height * 0.14);
  await p.mouse.down();
  await p.mouse.move(r.x + r.width * 0.7, r.y + r.height * 0.4, { steps: 3 });
  await p.mouse.up();
  await dialog.locator(".regionPicker span").waitFor();
}
await p.goto(process.argv[2] || "http://localhost:4173/");
await empty();
await research("式変形ステップ");
await click("次の式");
await dialog.locator(".formulaStep").evaluate(async (box) => {
  const animations = box.getAnimations({ subtree: true });
  await Promise.all(animations.map((a) => a.finished));
});
assert.equal(await dialog.locator(".katex").textContent(), "2x=6");
await p.screenshot({ path: "/tmp/lamina-derive.png" });
await dialog.getByLabel("この段の注釈").fill("subtract 4");
await click("式変形を挿入");
await sheet.locator(".mtable").first().waitFor();
await p.keyboard.press("F5");
const step = p.locator(".present .formulaStep");
await step.waitFor();
assert.match(await step.textContent(), /10/);
await p.keyboard.press("ArrowRight");
await step.getByText("subtract 4").waitFor();
await p.keyboard.press("ArrowRight");
await step.getByText("両辺を 2 で割る").waitFor();
await escape();
// An appended exit defaults to "after". It must wait for all three rows.
await sheet.locator(".mtable").first().click();
await tab("アニメーション");
await click("順序とタイミング");
await dialog.getByLabel("アニメーション", { exact: true }).selectOption("fade");
await dialog.getByLabel("効果を追加").selectOption("fade");
await click("完了");
await click("発表");
await p.locator(".present").waitFor();
await p.keyboard.press("ArrowRight");
await step.waitFor();
await p.keyboard.press("ArrowRight");
await step.getByText("subtract 4").waitFor();
await p.keyboard.press("ArrowRight");
await step.getByText("両辺を 2 で割る").waitFor();
const exitDelay = await p
  .locator(".present .leaving")
  .evaluate((el) => parseFloat(getComputedStyle(el).animationDelay));
assert.ok(exitDelay >= 0.7);
await step.waitFor({ state: "hidden" });
await escape();
await empty();
await research("式変形ステップ");
const tex = dialog.getByLabel("式変形のTeX");
await tex.fill(String.raw`3x &= 9 \\ x &= 3`);
await click("次の式");
assert.equal(await dialog.getByLabel("この段の注釈").inputValue(), "");
await tex.fill(String.raw`a &= 1 \\[1ex] b &= 2`);
await click("次の式");
assert.equal(await dialog.locator(".formulaStep .katex").textContent(), "b=2");
const note = dialog.getByLabel("この段の注釈");
await note.fill("second result");
await tex.fill(String.raw`a &= 1 \\[1ex] x &= 0 \\ b &= 2`);
await click("次の式");
assert.equal(await note.inputValue(), "");
await click("次の式");
assert.equal(await note.inputValue(), "second result");
await tex.fill(String.raw`a &= 1 \\ b &= 2`);
await click("次の式");
assert.equal(await note.inputValue(), "second result");
await tex.fill(String.raw`a &= 1 \\ b &= 2 \\ c &= 3`);
await click("次の式");
await note.fill("middle");
await tex.fill(String.raw`a &= 1 \\ c &= 3`);
await tex.fill(String.raw`a &= 1 \\ y &= 4 \\ c &= 3`);
await click("次の式");
assert.equal(await note.inputValue(), "middle");
await tex.fill(String.raw`a &= 1 \\ x &= 0 \\ y &= 4 \\ c &= 3`);
await click("次の式");
assert.equal(await note.inputValue(), "");
await click("次の式");
assert.equal(await note.inputValue(), "middle");
await click("式変形を挿入");
const animatedDeck = unpack(await save());
const savedSteps = animatedDeck.slides[0].items.find((t) => t.derivation);
assert.deepEqual(savedSteps.derivation, ["", "", "middle", ""]);
animatedDeck.title = "式変形の開始と終了";
savedSteps.animation = "fade";
savedSteps.followUps = [{ animation: "fade", exit: true, trigger: "click" }];
await empty();
await open(
  Buffer.from(
    zipSync({ "presentation.json": strToU8(JSON.stringify(animatedDeck)) }),
  ),
);
await p.locator('input[value="式変形の開始と終了"]').waitFor();
await p.keyboard.press("F5");
await p.locator(".present").waitFor();
assert.equal(await step.count(), 0);
for (const formula of ["a=1", "x=0", "y=4", "c=3"]) {
  await p.keyboard.press("ArrowRight");
  await step.locator(".katex").waitFor();
  assert.equal(await step.locator(".katex").textContent(), formula);
  if (formula === "y=4") await step.getByText("middle").waitFor();
}
await p.keyboard.press("ArrowRight");
await p.locator(".present .leaving").waitFor({ state: "attached" });
await p.keyboard.press("ArrowLeft");
await step.waitFor();
assert.equal(await step.locator(".katex").textContent(), "c=3");
await escape();
await empty();
animatedDeck.title = "表示時に終了";
delete savedSteps.followUps;
savedSteps.exit = true;
savedSteps.trigger = "with";
await open(
  Buffer.from(
    zipSync({ "presentation.json": strToU8(JSON.stringify(animatedDeck)) }),
  ),
);
await p.locator('input[value="表示時に終了"]').waitFor();
await p.keyboard.press("F5");
await p.locator(".present .leaving").waitFor({ state: "attached" });
await step.waitFor({ state: "hidden" });
await escape();
await empty();
await research("表");
await research("数値連携");
await dialog.getByLabel("数値の前").fill("Rate ");
await dialog.getByLabel("数値の後").fill("%");
await click("本文を挿入");
await sheet.getByText("Rate 1.02%").waitFor();
await sheet.locator("table").dblclick();
await p.getByLabel("2行 2列").fill("28");
await p
  .locator(".cellDiff")
  .getByText(/Rate 1.02% → Rate 28%/)
  .waitFor();
await click("適用");
await escape();
await sheet.getByText("Rate 28%").dblclick({ position: { x: 24, y: 12 } });
await sheet.locator("textarea").fill("Fixed");
await escape();
const linked = unpack(await save()).slides[0];
assert.equal(linked.items.find((t) => t.value === "Fixed").cellLink, undefined);

const sample = await browser.newPage({ viewport: { width: 400, height: 300 } });
await sample.setContent(`
<style>
body{font:18px Georgia;color:#162e50;margin:0}
article{margin:60px 100px 0}
h2{font-size:27px}
p{line-height:1.6;max-width:550px}
</style>
<h1 style="break-after:page">Sample paper</h1>
<article>
<small>QUANTITATIVE METHODS  /  EXAMPLE DATA</small>
<h2>Timing and sample size</h2>
<svg width="475" height="260" viewBox="0 0 475 260">
<path d="M50 20V215H460M50 165H460M50 115H460M50 65H460" stroke="#aabbcc" fill="none"/>
<path d="M50 190L146 152L240 104L343 68L450 40" fill="none" stroke="#244fe0" stroke-width="5"/>
<path d="M50 203L146 185L240 151L343 122L450 98" fill="none" stroke="#e16d29" stroke-width="5"/>
<text x="180" y="248">Sample size (n)</text><text x="66" y="42" fill="#244fe0">Baseline</text><text x="66" y="72" fill="#be5722">Optimized</text>
</svg>
<p><b>Figure 3b.</b> Execution time as a function of sample size. Each point represents the median of five runs on identical hardware.</p>
<h2>Experimental setup</h2>
<p>All trials used the same input data. The first run of each configuration was excluded from the comparison.</p>
</article>`);
const pdf = await sample.pdf({ printBackground: true });
const png = await sample.screenshot();
await sample.close();
await empty();
await research("Jupyter");
const notebook = {
  cells: [
    {
      id: "plot",
      outputs: [
        { data: { "image/png": png.toString("base64") } },
        {
          data: {
            "image/svg+xml": [
              '<svg width="100" height="50" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="10"/></svg>',
            ],
          },
        },
      ],
    },
  ],
};
async function loadNotebook() {
  await dialog.getByLabel("Jupyterノートブック").setInputFiles({
    name: "data.ipynb",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(notebook)),
  });
}
await loadNotebook();
await click("図を挿入");
await sheet.locator('img[alt*="出力 1"]').waitFor();
await research("Jupyter");
await loadNotebook();
await dialog.getByLabel("出力セル").selectOption("1");
await click("選択した図を差し替え");
const replaced = sheet.locator('img[alt*="出力 2"]');
await replaced.waitFor();
assert.equal(
  await replaced.evaluate((img) => getComputedStyle(img).objectFit),
  "contain",
);
await empty();
await research("画像比較");
await dialog.locator('input[type="file"]').setInputFiles(
  ["one", "two"].map((name) => ({
    name: name + ".png",
    mimeType: "image/png",
    buffer: png,
  })),
);
await selectRegion();
await dialog.getByLabel(/共通の縮尺/).fill("0.5");
await click("比較図を挿入");
await sheet.locator("img").nth(3).waitFor();
assert.equal(await sheet.locator('img[alt*="拡大図"]').count(), 2);

await empty();
const deck = unpack(await save());
const doi = "10.1234/sample";
deck.references = [
  { authors: "Doe", year: "2022", journal: "Test", title: "Paper", doi },
];
deck.title = "論文紹介 • 実行時間の比較";
await open(
  Buffer.from(zipSync({ "presentation.json": strToU8(JSON.stringify(deck)) })),
);
await p.locator('input[value="論文紹介 • 実行時間の比較"]').waitFor();
await research("論文PDF");
await dialog.locator('input[type="file"]').setInputFiles({
  name: "paper.pdf",
  mimeType: "application/pdf",
  buffer: pdf,
});
await dialog.getByLabel("出典").selectOption("0");
await dialog.getByRole("button", { name: "次へ" }).click();
await selectRegion();
await dialog.getByLabel("図番号").fill("Fig. 3b");
await p.screenshot({ path: "/tmp/lamina-lab.png" });
await click("切り抜きを新規スライドに追加");
await dialog.getByRole("button", { name: "前へ" }).click();
const keyboardPicker = dialog.locator(".regionPicker");
await keyboardPicker.press("Enter");
await keyboardPicker.press("ArrowLeft");
await keyboardPicker.press("Shift+ArrowRight");
await click("切り抜きを新規スライドに追加");
await click("2枚を現在のページの後に挿入");
await sheet.getByText("Doe · 2022 · Fig. 3b · p. 2 · " + doi).waitFor();
await research("発表プラン");
await dialog.getByLabel("3枚目 補足").check();
await click("発表に適用");
await research("想定質問");
await dialog.getByLabel("想定質問", { exact: true }).fill("測定条件は？");
await dialog
  .getByLabel("回答メモ", { exact: true })
  .fill("同一の入力で5回ずつ測定し、中央値で比較しました。");
await dialog.getByLabel("補足スライド").selectOption({ index: 1 });
await click("質問を保存");
const data = await save();
const stored = unpack(data).slides;
assert.equal(stored.length, 3);
const source = stored[1].items.find((t) => t.paperSource).paperSource;
assert.equal(source.page, 2);
const keyboardRegion = stored[2].items.find((t) => t.paperSource).paperSource
  .region;
assert.equal(keyboardRegion.x, 0.24);
assert.equal(keyboardRegion.w, 0.51);
assert.ok(Math.abs(source.region.w - 0.55) < 0.01);
await sheet.locator("img").first().dblclick();
await dialog.getByLabel("画像を変更").setInputFiles({
  name: "replacement.png",
  mimeType: "image/png",
  buffer: png,
});
await dialog.locator(".cropFrame img").evaluate((el) => el.decode());
await click("適用");
await sheet.locator('img[alt="replacement.png"]').waitFor();
assert.ok(!unpack(await save()).slides[1].items.some((t) => t.paperSource));
await empty();
await open(data);
await p
  .locator(".print")
  .getByText("Fig. 3b", { exact: true })
  .first()
  .waitFor({ state: "attached" });
await p.route("https://api.crossref.org/**", (route) =>
  route.fulfill({
    json: {
      message: {
        DOI: doi,
        "updated-by": [
          { type: "retraction", DOI: "10.1234/notice" },
          { type: "correction" },
        ],
      },
    },
  }),
);
await research("発表前チェック");
await click("訂正・撤回を確認");
await dialog.getByText("撤回", { exact: true }).waitFor();
await dialog.getByText("訂正", { exact: true }).waitFor();
await click("2枚目へ");
await sheet.getByText("Fig. 3b", { exact: true }).waitFor();
const popup = p.waitForEvent("popup");
await p.getByTitle("発表者ツール").click();
const desk = await popup;
desk.setDefaultTimeout(8000);
await desk.getByText(/原文 · Fig. 3b/).click();
await desk.locator(".paperSnapshot img").evaluate((el) => el.decode());
await desk.screenshot({ path: "/tmp/lab-desk.png" });
await desk.locator(".paperSnapshot span").waitFor();
await desk.getByText("閉じる", { exact: true }).click();
await desk.getByText(/測定条件/).click();
await desk.getByText(/中央値で比較/).waitFor();
assert.doesNotMatch(
  await p.locator(".present").textContent(),
  /中央値で比較|測定条件/,
);
await desk.screenshot({ path: "/tmp/lamina-qa.png" });
await desk.getByText(/補足を投影/).click();
await p.locator(".present").getByText("Fig. 2", { exact: true }).waitFor();
await desk.getByText("本編へ戻る").click();
await p.locator(".present").getByText("Fig. 3b", { exact: true }).waitFor();
await escape();
await tab("校閲");
await click("配布用コピー");
const copy = unpack(await file("コピーを保存"));
assert.ok(copy.slides[1].items.some((t) => t.kind === "image"));
assert.doesNotMatch(JSON.stringify(copy), /paperSource|中央値で比較|測定条件/);
assert.deepEqual(errors, []);
await browser.close();
console.log("Research tools passed");
