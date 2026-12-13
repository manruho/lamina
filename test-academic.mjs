import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch();
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  serviceWorkers: "block",
});
p.setDefaultTimeout(7000);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e);
  console.log(e);
});
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const tab = (name) => p.getByRole("tab", { name, exact: true }).click();
const escape = () => p.keyboard.press("Escape");
const sheet = p.locator(".sheet");
const dialog = p.locator(".researchDialog");
const upload = p.locator('input[accept*=".lamina"]');
async function exportAs(name) {
  await click("書き出し");
  const file = p.waitForEvent("download");
  await click(name);
  return (await file).path();
}
await p.goto(process.argv[2] || "http://localhost:4173/");
await click("ファイル");
await click("新規作成");
await p.getByRole("button", { name: "プロパティ", exact: true }).click();
await p.getByLabel("用紙サイズ").selectOption("A0");
await tab("研究");
await click("共有マクロ");
await p.getByLabel("マクロ定義").fill("\\newcommand{\\field}[1]{\\mathbb{#1}}");
await click("全スライドに適用");
await click("数式");
const tex = p.getByLabel("LaTeX", { exact: true });
await tex.fill("x \\in \\field{R}");
await tex.evaluate((el) => el.setSelectionRange(0, 1));
await p.getByTitle("ステップ 1 で強調").click();
assert.equal(await tex.inputValue(), "\\stepA{x} \\in \\field{R}");
await sheet.locator('.equation .katex [style*="royalblue"]').first().waitFor();
assert.equal(await p.locator(".texWarning").count(), 0);
await click("自動採番");
assert.match(await sheet.textContent(), /式 \(1\)/);
await p.locator('input[accept="image/*"]').setInputFiles({
  name: "plot.svg",
  mimeType: "image/svg+xml",
  buffer: Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="120"><path d="M0 100L300 15" stroke="blue"/></svg>',
  ),
});
await sheet.locator("img").waitFor();
await p.evaluate(() => document.fonts.ready);
const pdf = await p.pdf({
  preferCSSPageSize: true,
  printBackground: true,
  path: "/tmp/academic.pdf",
});
const raw = pdf.toString("latin1");
assert.match(raw, /KaTeX/);
assert.ok(!raw.includes("/Subtype /Image"));
assert.equal((raw.match(/\/Type \/Page\b/g) || []).length, 1);
assert.match(raw, /\/MediaBox \[0 0 337\d[^ ]* 238\d/);
const pptx = await exportAs("PowerPoint（編集可能）");
await p.locator("main:not([inert])").waitFor();
await p.keyboard.press("F5");
const marked = p.locator('.present .katex [style*="royalblue"]');
await p.locator(".present .katex").waitFor();
assert.equal(await marked.count(), 0);
await p.keyboard.press("ArrowRight");
await marked.first().waitFor();
await escape();
await tab("研究");
await click("Markdown");
await dialog
  .locator("textarea")
  .fill("# Results\n- **Domain** $\\field{C}$\n---\n# Backup");
await click("現在のページの後に追加");
await sheet.locator(".mathInText .katex").waitFor();
await click("定理・証明");
await dialog
  .locator("textarea")
  .fill("For any $x \\in \\field{R}$, we have $x^2 \\geq 0$.");
await dialog.getByRole("button", { name: "挿入" }).click();
assert.match(await sheet.textContent(), /定理 1/);
await click("相互参照");
await dialog.getByText("式 (1)", { exact: true }).click();
assert.match(await sheet.textContent(), /式 \(1\)/);
await escape();
await p.screenshot({ path: "/tmp/academic.png" });
await click("発表プラン");
await click("5分版");
await dialog.getByLabel("1枚目 5分").uncheck();
await dialog.getByLabel("3枚目 補足").check();
await dialog.getByLabel("2枚目 目標秒数").fill("90");
await click("発表に適用");
await p.keyboard.press("F5");
await p.locator(".present .theorem").waitFor();
await p.keyboard.press("z");
await p.locator('.present .screen > div[style*="scale(2)"]').waitFor();
await p.keyboard.press("z");
await p.keyboard.press("q");
await p.getByPlaceholder("補足資料を検索").fill("back");
await p.locator(".overview button").filter({ hasText: "Backup" }).click();
await p.keyboard.press("q");
await p.locator(".present .theorem").waitFor();
await escape();
await tab("スライドショー");
await click("リハーサル");
await p.locator(".present .theorem").waitFor();
await escape();
await dialog.getByText("00:00").first().waitFor();
await escape();
await tab("研究");
await click("文献・引用");
await p.route("https://api.datacite.org/**", (route) =>
  route.fulfill({
    json: {
      data: {
        attributes: {
          titles: [{ title: "Sample preprint" }],
          creators: [{ name: "Doe" }],
          publicationYear: 2017,
          doi: "10.48550/arxiv.1706.03762",
        },
      },
    },
  }),
);
await dialog.getByPlaceholder(/arXiv/).fill("https://arxiv.org/abs/1706.03762");
await click("オンライン検索");
await click("確認して追加");
await click("文献を追加");
await click("番号引用");
assert.match(await sheet.textContent(), /\[1\]/);
assert.match(
  await p.locator(".print .paper").last().textContent(),
  /参考文献.*Sample preprint/,
);
const json = await exportAs("JSON（Git 用）");
const data = JSON.parse(await readFile(json, "utf8"));
assert.equal(data.slides.length, 3);
assert.equal(data.minutes, 5);
assert.equal(data.slides[1].seconds, 90);
assert.ok(data.slides[1].practice >= 0);
const html = await exportAs("HTML スライド");
const viewer = await browser.newPage();
await viewer.context().setOffline(true);
await viewer.setContent(await readFile(html, "utf8"));
assert.equal(await viewer.locator(".frame").count(), 4);
await viewer.close();
await p.keyboard.press("F5");
const screen = p.locator(".present .screen");
await screen.locator(".theorem").waitFor();
await p.keyboard.press("p");
async function markSlide() {
  const box = await screen.locator("svg.ink").boundingBox();
  await p.mouse.move(box.x + 120, box.y + 120);
  await p.mouse.down();
  await p.mouse.move(box.x + 190, box.y + 160, { steps: 4 });
  await p.mouse.up();
  await screen.locator("svg.ink path").waitFor();
}
await markSlide();
await p.keyboard.press("End");
await screen.getByText("参考文献", { exact: true }).waitFor();
await markSlide();
const saveInk = p.getByTitle("書き込みをスライドに保存");
await saveInk.click();
await saveInk.waitFor({ state: "detached" });
assert.equal(await screen.locator("svg.ink path").count(), 1);
await p.keyboard.press("Home");
await screen.locator("img[alt=手描き]").waitFor();
await p.keyboard.press("End");
await screen.locator("svg.ink path").waitFor();
await escape();
const inkDeck = JSON.parse(
  await readFile(await exportAs("JSON（Git 用）"), "utf8"),
);
assert.equal(
  inkDeck.slides[1].items.filter((t) => t.alt === "手描き").length,
  1,
);
await tab("スライドショー");
await click("自動送り");
await p.getByLabel("自動送りの間隔（秒）").fill("0.8");
await p.getByLabel("最後まで進んだら先頭から繰り返す").check();
await click("すべてに適用");
await p.keyboard.press("F5");
await screen.getByText("参考文献", { exact: true }).waitFor();
await screen.locator(".theorem").waitFor();
await escape();
await upload.setInputFiles({
  name: "roundtrip.lamina.json",
  mimeType: "application/json",
  buffer: Buffer.from(JSON.stringify(data)),
});
await sheet.locator(".equation .katex").waitFor();
const hidden = structuredClone(data);
hidden.slides[1].skip = true;
await upload.setInputFiles({
  name: "hidden.json",
  mimeType: "application/json",
  buffer: Buffer.from(JSON.stringify(hidden)),
});
const printPages = p.locator(".print .paper");
assert.match(await printPages.nth(1).textContent(), /\[1\]/);
assert.match(await printPages.last().textContent(), /Sample preprint/);
await click("書き出し");
await click("配布資料と一括出力");
const handouts = p.locator(".handouts");
assert.doesNotMatch(await handouts.textContent(), /Sample preprint/);
await p.getByLabel("非表示を含める").check();
assert.match(await handouts.textContent(), /Sample preprint/);
const startPage = p.getByRole("dialog").getByLabel("開始");
await startPage.fill("2");
assert.match(await handouts.textContent(), /式 \(1\)/);
assert.doesNotMatch(await handouts.textContent(), /参照先なし/);
await startPage.fill("3");
assert.doesNotMatch(await handouts.textContent(), /Sample preprint/);
await startPage.fill("4");
assert.equal(await handouts.locator(".paper").count(), 1);
assert.match(await handouts.textContent(), /参考文献.*Sample preprint/);
await p.getByLabel("非表示を含める").uncheck();
assert.doesNotMatch(await handouts.textContent(), /Sample preprint/);
await escape();
const shared = await exportAs("HTML スライド");
assert.doesNotMatch(await readFile(shared, "utf8"), /Sample preprint/);
const staged = structuredClone(data);
const [intro, body] = staged.slides;
intro.exclude = [];
intro.items.find((t) => t.kind === "math").animation = "fade";
body.exclude = [5];
intro.masterId = "master";
staged.masters = [
  {
    ...body,
    id: "master",
    name: "Page count",
    items: [
      { ...body.items[0], id: "counter", value: "{{page}} of {{pages}}" },
    ],
  },
];
await upload.setInputFiles({
  name: "staged.json",
  mimeType: "application/json",
  buffer: Buffer.from(JSON.stringify(staged)),
});
await sheet.getByText("1 of 3").waitFor();
await p.keyboard.press("F5");
await p.locator(".present").getByText("1 of 3").waitFor();
await p.keyboard.press("q");
await p.locator(".overview button").filter({ hasText: "Backup" }).click();
await p.keyboard.press("q");
await p.locator(".present").getByText("1 of 3").waitFor();
assert.equal(await p.locator(".present .equation").count(), 0);
await p.keyboard.press("ArrowRight");
await marked.first().waitFor();
await escape();
await tab("研究");
await click("コード");
await sheet.locator(".highlightLine .hljs-keyword").waitFor();
const editor = p.getByLabel("コードを編集", { exact: true });
await editor.fill("x = 1\ny = 2");
await editor.press("Control+a");
await editor.press("Tab");
assert.equal(await editor.inputValue(), "    x = 1\n    y = 2");
await editor.press("Shift+Tab");
assert.equal(await editor.inputValue(), "x = 1\ny = 2");
await editor.fill("    a\n    b");
await editor.evaluate((field) => field.setSelectionRange(4, 8));
await editor.press("Shift+Tab");
assert.equal(
  await editor.evaluate((field) =>
    field.value.slice(field.selectionStart, field.selectionEnd),
  ),
  "a\n",
);
await editor.fill("# 準備:");
await editor.press("End");
await editor.press("Enter");
assert.equal(await editor.inputValue(), "# 準備:\n");
await editor.fill('if flag == "#": # 条件');
await editor.press("End");
await editor.press("Enter");
assert.equal(await editor.inputValue(), 'if flag == "#": # 条件\n    ');
await editor.fill("def energy(m, c):");
await editor.press("End");
await editor.press("Enter");
assert.equal(await editor.inputValue(), "def energy(m, c):\n    ");
await editor.fill(
  "def energy(m, c):\n    return m * c**2\n\nmass = 2.0\nspeed = 3e8\nprint(energy(mass, speed))",
);
await p.getByLabel("強調する行").fill("1-2, 5");
await p.getByRole("button", { name: "1行目を強調", exact: true }).click();
assert.equal(await p.getByLabel("強調する行").inputValue(), "2,5");
assert.deepEqual(
  await sheet.locator(".highlightLine .lineNo").allTextContents(),
  ["2", "5"],
);
await p.screenshot({ path: "/tmp/code-panel.png" });
const narrow = await editor.boundingBox();
await p.getByTitle("パネルを広げる").click();
assert.ok((await editor.boundingBox()).width > narrow.width);
await p.getByTitle("パネルを縮める").click();
const opacity = p
  .locator(".props")
  .getByRole("slider", { name: "不透明度", exact: true });
await opacity.press("ArrowLeft");
assert.equal(await opacity.locator("..").locator("span").innerText(), "95%");
await opacity.press("End");
await p.screenshot({ path: "/tmp/numeric-panel.png" });
await click("グラフ");
await click("データを編集");
const input = p.locator(".dataDialog input[type=file]");
await input.setInputFiles({
  name: "plot.json",
  mimeType: "application/json",
  buffer: Buffer.from('[{"x":"a","y":42},{"x":"b","y":21}]'),
});
await p.locator(".dataDialog").getByTitle("ヒートマップ").click();
await p.locator(".dataPreview .heatmap").getByText("42").waitFor();
await input.setInputFiles({
  name: "table.tex",
  mimeType: "text/plain",
  buffer: Buffer.from(
    "\\begin{tabular}{cc} x & y \\\\ a & 12 \\\\ b & 24 \\\\ \\end{tabular}",
  ),
});
await p.locator(".dataPreview .heatmap").getByText("24").waitFor();
await p.evaluate(() => {
  window.csv = "x,y\na,81";
  window.showOpenFilePicker = async () => [
    {
      name: "experiment.csv",
      getFile: async () => new File([window.csv], "experiment.csv"),
    },
  ];
});
await click("元データを連携");
await p.locator(".dataPreview .heatmap").getByText("81").waitFor();
await click("適用");
await sheet.locator(".heatmap").dblclick();
await p.evaluate(() => (window.csv = "x,y\na,95"));
await click("experiment.csv から更新");
await p.locator(".dataPreview .heatmap").getByText("95").waitFor();
await click("適用");
await sheet.locator(".heatmap").getByText("95").waitFor();
await click("ファイル");
await click("新規作成");
await tab("研究");
await click("コードから作図");
await dialog.getByAltText("作図プレビュー").waitFor();
await click("SVG を挿入");
await sheet.locator("img").dblclick();
await click("量子回路");
await dialog.getByAltText("作図プレビュー").waitFor();
await click("図を更新");
await sheet.locator("img").evaluate((img) => img.decode());
await escape();
await click("化学式");
await sheet.locator(".equation .katex").waitFor();
await escape();
await p.screenshot({ path: "/tmp/figure.png" });
await click("文献・引用");
await click("BibTeX 読み込み");
await dialog
  .locator("textarea")
  .fill('[{"title":"Quantum optics","author":[{"family":"Doe"}]}]');
await click("取り込む");
await dialog.getByRole("status").waitFor();
await click("番号引用");
const archive = await exportAs("Lamina ファイル");
await upload.setInputFiles({
  name: "graph.lamina",
  mimeType: "application/zip",
  buffer: await readFile(archive),
});
await tab("研究");
await sheet.locator("img").dblclick();
assert.match(await p.getByLabel("作図ソース").inputValue(), /quantikz/);
await escape();
// Reordering slides should change the numbers and the bibliography together.
await click("Markdown");
await dialog.locator("textarea").fill("# Second paper");
await click("現在のページの後に追加");
await click("文献・引用");
await p.route("https://api.crossref.org/**", (route) =>
  route.fulfill({
    json: { message: { title: ["Another paper"], DOI: "10.1234/a" } },
  }),
);
await dialog.getByPlaceholder(/arXiv/).fill("https://doi.org/10.1234/a");
await click("オンライン検索");
await click("確認して追加");
await click("文献を追加");
await click("番号引用");
assert.match(await sheet.textContent(), /\[2\]/);
await p.getByTitle("スライド一覧", { exact: true }).click();
await p.getByTitle("前に移動", { exact: true }).click();
assert.match(
  await p.locator(".sortPage").first().textContent(),
  /Second paper.*\[1\]/,
);
assert.match(
  await p.locator(".print .paper").last().textContent(),
  /Another paper.*Quantum optics/,
);
await escape();
await upload.setInputFiles({
  name: "proof.pptx",
  mimeType: "application/zip",
  buffer: await readFile(pptx),
});
await click("新しい資料で開く");
await sheet.locator(".equation .mathbb").first().waitFor();
await click("ファイル");
await click("新規作成");
await upload.setInputFiles({
  name: "proof.pptx",
  mimeType: "application/zip",
  buffer: await readFile(pptx),
});
await click("選択したページを挿入");
await sheet.locator(".equation .mathbb").first().waitFor();
const paragraph = "実験データ".repeat(250);
await upload.setInputFiles({
  name: "long.md",
  mimeType: "text/markdown",
  buffer: Buffer.from("**" + paragraph + "**"),
});
await sheet
  .getByText(/実験データ/)
  .first()
  .waitFor();
const parts = p.locator(".print .paper .element");
assert.equal((await parts.allTextContents()).join(""), paragraph);
assert.ok(
  await parts.evaluateAll((nodes) =>
    nodes.every((t) => t.offsetTop + t.scrollHeight <= 720),
  ),
);
// The last space before the 520-character page boundary is inside the formula.
await upload.setInputFiles({
  name: "inline.md",
  mimeType: "text/markdown",
  buffer: Buffer.from("あ".repeat(450) + "$x + y$" + "い".repeat(150)),
});
await sheet
  .getByText(/あああ/)
  .first()
  .waitFor();
assert.equal(await parts.locator(".mathInText .katex").count(), 1);
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "Shared LaTeX, staged highlighting, vector poster, blocks, talks, references, offline sharing and data import passed",
);
