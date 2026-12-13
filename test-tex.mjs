import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const browser = await chromium.launch();
const p = await browser.newPage({
  viewport: { width: 1366, height: 820 },
  serviceWorkers: "block",
});
p.setDefaultTimeout(7000);
const errors = [];
p.on("pageerror", (err) => {
  console.error(err);
  errors.push(err);
});
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const tab = (name) => p.getByRole("tab", { name, exact: true }).click();
const key = (name) => p.keyboard.press(name);
const sheet = p.locator(".sheet");
const formula = sheet.locator(".equation");
const field = p.getByLabel("TeX ソース");
const paste = (text) =>
  p.evaluate((value) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", value);
    document.body.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData, bubbles: true }),
    );
  }, text);

await p.goto(process.argv[2] || "http://localhost:4173/");
await click("ファイル");
await click("新規作成");
await tab("研究");
await click("共有マクロ");
await p.getByLabel("マクロ定義").fill("\\newcommand{\\field}[1]{\\mathbb{#1}}");
await click("全スライドに適用");
await key("Backslash");
await field.pressSequentially("fie");
await key("Tab");
assert.equal(await field.inputValue(), "\\field ");
await field.pressSequentially("{R}");
await sheet.locator(".texDraft .mathbb").waitFor();
await key("Control+Enter");
await formula.locator(".mathbb").waitFor();
await key("F2");
await field.fill("\\frac{");
await p.getByRole("alert").waitFor();
await key("Control+Enter");
assert.ok(await field.isVisible());
await key("Escape");
await formula.locator(".mathbb").waitFor();
await formula.dblclick();
assert.equal(await field.inputValue(), "\\field {R}");
await field.fill("$$\\frac{1}{n} \\sum_{i=1}^n x_i$$");
await click("更新");
await formula.locator(".mfrac").first().waitFor();
await key("Control+z");
await formula.locator(".mathbb").waitFor();
await key("Control+y");
await formula.locator(".mfrac").first().waitFor();

await key("Alt+Equal");
await click("式変形");
await sheet.locator(".texDraft .mtable").waitFor();
await p.screenshot({ path: "/tmp/lamina-tex.png" });
await key("Control+Enter");
assert.equal(await formula.count(), 2);

await paste("\\[\n\\sqrt{x^2+y^2}\n\\]");
await formula.locator(".sqrt").first().waitFor();
await paste("本文 $x$ と \\(y\\) と $$z$$");
assert.equal(await sheet.locator(".mathInText").count(), 3);
assert.equal(await formula.count(), 3);
await sheet.getByText(/本文/).first().dblclick();
const text = sheet.locator("textarea");
await text.fill("集合 x^2");
await text.evaluate((el) => el.setSelectionRange(3, 6));
await key("Alt+Equal");
assert.equal(await text.inputValue(), "集合 \\(x^2\\)");
await key("Escape");
await sheet.locator(".mathInText .katex").waitFor();
await sheet.getByText(/集合/).first().dblclick();
await text.fill("x^2 +\ny^2");
await key("Control+a");
await key("Alt+Equal");
assert.equal(await text.inputValue(), "\\(x^2 +\ny^2\\)");
await key("Escape");
await sheet.locator(".mathInText .katex").waitFor();
await click("書き出し");
const file = p.waitForEvent("download");
await click("Lamina ファイル");
const bytes = await readFile(await (await file).path());
await click("ファイル");
await click("新規作成");
await p.locator('input[accept*=".lamina"]').setInputFiles({
  name: "math.lamina",
  mimeType: "application/zip",
  buffer: bytes,
});
await formula.locator(".mtable").first().waitFor();
assert.equal(await formula.count(), 3);
await formula.first().dblclick();
assert.equal(await field.inputValue(), "\\frac{1}{n} \\sum_{i=1}^n x_i");
await key("Escape");
await tab("研究");
await click("TeX 入力");
await field.fill("$$\\text{Cost: }\\$5$$");
await sheet.locator(".texDraft .katex").waitFor();
assert.equal(await p.locator(".texDock [role=alert]").count(), 0);
await field.fill("x");
await key("Control+a");
await p.locator(".texDock").getByText("分数").click();
assert.equal(await field.inputValue(), "\\frac{x}{b}");
await key("Escape");
await click("Markdown");
await p
  .locator(".researchDialog textarea")
  .fill(
    "# 結果\r\n$$\r\n\\begin{aligned}\na&=b\\\\\n&=c\n\\end{aligned}\n$$\n本文 $x$$y$ $\\begin{pmatrix}a\\end{pmatrix}$\n\\[\\field{R}\\]\n---\n\\begin{align*}\nx &= 1\n\\end{align*}\n費用$$\\frac{\\$5}{n}$$です\n次の段落",
  );
await click("現在のページの後に追加");
await sheet.locator(".equation .mathbb").waitFor();
assert.equal(await formula.count(), 2);
assert.equal(await sheet.locator(".mathInText").count(), 3);
await key("PageDown");
await formula.locator(".mtable").waitFor();
assert.equal(await formula.count(), 2);
const rows = await sheet.locator(".element").evaluateAll((els) =>
  els.map((el) => ({
    top: el.offsetTop,
    bottom: el.offsetTop + el.scrollHeight,
  })),
);
assert.equal(rows.length, 5);
for (let i = 1; i < rows.length; i++)
  assert.ok(rows[i].top >= rows[i - 1].bottom);
await click("Markdown");
await p
  .locator(".researchDialog textarea")
  .fill("例 \\\\begin{equation}x\\end{equation}");
await click("現在のページの後に追加");
assert.equal(await formula.count(), 0);
assert.match(await sheet.textContent(), /begin\{equation\}/);
await click("Markdown");
await p
  .locator(".researchDialog textarea")
  .fill(
    "# 前$$x$$後\n**始め$$y$$終わり**\n---\n\\(\\begin{aligned}\na\\\\b\\\\c\\\\d\\\\e\\\\f\n\\end{aligned}\\)\n$$z$$   \n次の行 *** p < 0.001、 **補正済み** PIN: **** **測定値***(推定)",
  );
await click("現在のページの後に追加");
assert.equal(await formula.count(), 2);
assert.doesNotMatch(await sheet.textContent(), /\*\*/);
for (const label of ["前", "後", "始め", "終わり"]) {
  const part = sheet.getByText(label, { exact: true });
  assert.equal(
    await part.evaluate((el) => getComputedStyle(el).fontWeight),
    "700",
  );
}
await key("PageDown");
await sheet.locator(".mathInText .mtable").waitFor();
assert.equal(await formula.count(), 1);
const inlineRow = sheet.locator(".element").first();
assert.ok(await inlineRow.evaluate((el) => el.scrollHeight <= el.offsetHeight));
assert.match(await sheet.textContent(), /\*{3} p < 0\.001、 補正済み/);
assert.equal(
  await sheet
    .getByText("補正済み", { exact: true })
    .evaluate((el) => getComputedStyle(el).fontWeight),
  "700",
);
assert.match(await sheet.textContent(), /PIN: \*{4} 測定値\*\(推定\)/);
assert.equal(
  await sheet
    .getByText("測定値", { exact: true })
    .evaluate((el) => getComputedStyle(el).fontWeight),
  "700",
);
const last = await sheet
  .locator(".element")
  .evaluateAll((els) =>
    els.slice(-2).map((el) => ({ y: el.offsetTop, h: el.offsetHeight })),
  );
assert.equal(last[1].y - last[0].y - last[0].h, 12);
await click("Markdown");
await p
  .locator(".researchDialog textarea")
  .fill("**推定値は $x$**です\n\u{1F4CC}**【重要】**");
await click("現在のページの後に追加");
await sheet.locator(".mathInText .katex").waitFor();
assert.doesNotMatch(await sheet.textContent(), /\*\*/);
for (const label of ["推定値は", "【重要】"]) {
  assert.equal(
    await sheet
      .getByText(label, { exact: true })
      .evaluate((el) => getComputedStyle(el).fontWeight),
    "700",
  );
}
await click("ファイル");
await click("新規作成");
await tab("デザイン");
await p.getByLabel("スライドの背景", { exact: true }).fill("#000000");
await tab("研究");
await key("Alt+Equal");
await field.fill("x^2");
const ink = (node) => getComputedStyle(node).color;
assert.equal(
  await sheet.locator(".texDraft").evaluate(ink),
  "rgb(255, 255, 255)",
);
await key("Control+Enter");
await paste("$$y^2$$");
assert.deepEqual(
  await formula.evaluateAll((nodes) =>
    nodes.map((node) => getComputedStyle(node).color),
  ),
  ["rgb(255, 255, 255)", "rgb(255, 255, 255)"],
);
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "TeX keyboard entry, macros, templates, undo, paste, reload and Markdown passed",
);
