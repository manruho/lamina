import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";
import { chromium } from "playwright";

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(8000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const click = (name, scope = p) =>
  scope.getByRole("button", { name, exact: true }).first().click();
const tab = (name) => p.getByRole("tab", { name, exact: true }).click();
const gallery = p.locator(".fxGallery");
const timeline = p.locator(".timeline");
const object = (text) => p.locator(".sheet .element").filter({ hasText: text });
const title = "波の干渉と";
const second = "重ね合わせの原理";
async function exportFile(name) {
  await click("書き出し");
  const download = p.waitForEvent("download");
  await click(name);
  return unzipSync(await readFile(await (await download).path()));
}
try {
  await p.goto(process.argv[2] || "http://localhost:4173/");
  await object(title).click();
  await tab("アニメーション");
  await click("効果一覧");
  await gallery.waitFor();
  await p.screenshot({ path: "/tmp/lamina-effects.png" });
  for (const [category, count] of [
    ["開始", 31],
    ["強調", 16],
    ["移動経路", 12],
    ["終了", 31],
  ]) {
    await gallery
      .locator(".fxCategories button")
      .filter({ hasText: category })
      .click();
    assert.equal(await gallery.locator(".fxGrid button").count(), count);
  }
  await gallery
    .locator(".fxCategories button")
    .filter({ hasText: "開始" })
    .click();
  await click("ひし形", gallery);
  await click("効果を追加");
  await click("パルス", gallery);
  await click("順序とタイミング");
  await timeline.locator(".followUp").click();
  await timeline.getByLabel("繰り返し").selectOption("3");
  await timeline.getByLabel("速度の変化").selectOption("linear");
  await timeline.getByLabel("効果を追加").selectOption("orbit");
  await timeline.getByLabel("移動幅").press("ArrowRight");
  await click("効果の順序を上げる", timeline);
  assert.match(
    await timeline.locator(".followUp").first().innerText(),
    /円軌道/,
  );
  await click("効果の順序を下げる", timeline);
  await timeline.getByLabel("開始タイミング").selectOption("click");
  await timeline.getByLabel("効果を追加").selectOption("fade");
  await p.screenshot({ path: "/tmp/lamina-chain.png" });
  await click("プレビュー", timeline);
  const preview = timeline.locator(".animatedItem").filter({ hasText: title });
  assert.deepEqual(
    await preview.evaluate((el) =>
      el.getAnimations().map((a) => a.animationName),
    ),
    ["lm-diamond", "lm-pulse", "lm-orbit", "fade"],
  );
  await click("停止", timeline);
  await click("完了", timeline);
  await click("アニメーションのコピー");
  await object(second).click();
  await tab("画面切り替え");
  await click("切り替え一覧");
  await click("上へワイプ", gallery);
  const deck = JSON.parse(
    strFromU8((await exportFile("Lamina ファイル"))["presentation.json"]),
  );
  const animated = deck.slides[0].items.filter((t) => t.animation);
  assert.equal(animated.length, 2);
  assert.deepEqual(animated[0].followUps, animated[1].followUps);
  assert.deepEqual(
    animated.map((t) => t.pathDistance),
    [130, 130],
  );
  assert.equal(animated[0].followUps[0].iterations, 3);
  assert.equal(animated[0].followUps[0].easing, "linear");
  assert.equal(animated[0].followUps[2].exit, true);
  const pptx = await exportFile("PowerPoint（編集可能）");
  assert.match(strFromU8(pptx["ppt/slides/slide1.xml"]), /<p:wipe dir="u"/);
  await p.getByText("保存済み", { exact: true }).waitFor({ state: "attached" });
  await p.reload();
  await object(title).locator(".animationOrder").waitFor();
  await p.keyboard.press("F5");
  const stage = p.locator(".present");
  await stage.locator(".transitionSheet.wipeUp").waitFor();
  assert.equal(
    await stage
      .locator(".transitionSheet")
      .evaluate((el) => el.style.background),
    await p.evaluate((bg) => {
      const layer = document.createElement("div");
      layer.style.background = bg;
      return layer.style.background;
    }, deck.slides[0].bg),
  );
  const target = stage.locator(".element").filter({ hasText: title });
  assert.equal(await target.count(), 0);
  await p.keyboard.press("ArrowRight");
  await target.waitFor({ state: "attached" });
  assert.deepEqual(
    await target.evaluate((el) =>
      el.getAnimations().map((a) => a.animationName),
    ),
    ["lm-diamond", "lm-pulse"],
  );
  await p.keyboard.press("ArrowRight");
  await stage.locator(".orbit").waitFor();
  assert.deepEqual(
    await target.evaluate((el) =>
      el.getAnimations().map((a) => a.animationName),
    ),
    ["lm-orbit", "fade"],
  );
  await target.waitFor({ state: "hidden" });
  await p.keyboard.press("ArrowLeft");
  await target.waitFor();
  assert.equal(await target.evaluate((el) => el.getAnimations().length), 0);
  await p.keyboard.press("Escape");
  await stage.waitFor({ state: "hidden" });
  await object(title).click();
  await tab("アニメーション");
  await click("効果なし");
  assert.equal(await object(title).locator(".animationOrder").count(), 0);
  assert.equal(await object(second).locator(".animationOrder").count(), 1);
  await object(second).click();
  await click("効果なし");
  await object(title).click();
  await click("順序とタイミング");
  const effects = await timeline
    .getByLabel("アニメーション", { exact: true })
    .evaluate((select) =>
      Array.from(select.options, (option) => option.value).filter(Boolean),
    );
  await timeline
    .getByLabel("アニメーション", { exact: true })
    .selectOption("fade");
  await timeline.getByLabel("段落ごとに表示").check();
  await timeline.getByLabel("効果を追加").selectOption("glow");
  await timeline.getByLabel("開始タイミング").selectOption("click");
  await click("完了", timeline);
  await p.keyboard.press("F5");
  await stage.waitFor();
  await p.keyboard.press("ArrowRight");
  await stage.locator(".motionParagraph").waitFor();
  assert.equal(await target.innerText(), title);
  await p.keyboard.press("ArrowRight");
  await stage.locator(".motionParagraph").nth(1).waitFor();
  assert.match(await target.innerText(), /ノイズキャンセリング/);
  await p.keyboard.press("ArrowRight");
  await stage.locator(".glow").waitFor();
  await p.keyboard.press("ArrowLeft");
  await p.keyboard.press("ArrowLeft");
  assert.equal(await target.innerText(), title);
  await p.keyboard.press("Escape");
  await stage.waitFor({ state: "hidden" });

  // Exercise every selectable preset through file import and the slideshow.
  deck.slides[0].items = effects.map((animation, i) => ({
    ...animated[0],
    id: "effect" + i,
    value: animation,
    runs: undefined,
    followUps: undefined,
    animation,
    trigger: "with",
    duration: 5,
    x: 100,
    y: 100,
  }));
  deck.slides[1].items = [
    {
      ...animated[0],
      id: "autoExit",
      animation: "fade",
      duration: 0.8,
      followUps: [{ animation: "fade", trigger: "after", exit: true }],
      kind: "math",
      value: "\\stepE{x}",
      runs: undefined,
    },
  ];
  await p.locator('input[accept*=".lamina"]').setInputFiles({
    name: "effects.lamina.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(deck)),
  });
  await object("figureEight").waitFor();
  // Use the newly rendered deck's own button after importing. The global
  // shortcut listener is replaced in a passive effect after the render.
  await click("発表");
  await stage.locator(".figureEight").waitFor();
  const frames = await stage.locator(".animatedItem").evaluateAll((items) =>
    items.map((el) => {
      const [animation] = el.getAnimations();
      if (!animation) return el.innerText;
      animation.pause();
      animation.currentTime = 1250;
      if (
        el.innerText === "orbit" &&
        getComputedStyle(el).translate !== "65px 65px"
      )
        return getComputedStyle(el).translate;
      return null;
    }),
  );
  assert.equal(frames.length, 59);
  assert.deepEqual(frames.filter(Boolean), []);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.keyboard.press("ArrowRight");
  await stage.locator(".figureEight").waitFor({ state: "detached" });
  await p.keyboard.press("ArrowRight");
  const autoExit = stage.locator(".leaving");
  await autoExit.waitFor();
  await autoExit.waitFor({ state: "hidden" });
  await p.keyboard.press("ArrowRight");
  await stage.locator(".leaving").waitFor({ state: "detached" });
  await stage
    .getByText("3 / 6", { exact: false })
    .first()
    .waitFor({ state: "attached" });
  assert.deepEqual(errors, []);
  console.log(
    "Effect gallery, chained preview, copying, persistence, playback and PowerPoint transition passed",
  );
} finally {
  await browser.close();
}
