import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(8000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const dialog = p.locator(".simEditor");
const insert = dialog.getByRole("button", { name: "挿入", exact: true });
const code = dialog.getByRole("textbox");
const canvas = p.locator(".simulation canvas");
const clock = p.locator(".simTransport output");
async function running() {
  await p.waitForFunction(
    () =>
      Number.parseFloat(document.querySelector(".simTransport output")?.value) >
        0.1 || document.querySelector(".simulation [role=alert]"),
  );
  assert.deepEqual(
    await p.locator(".simulation [role=alert]").allTextContents(),
    [],
  );
}
async function save(name) {
  await click("書き出し");
  const download = p.waitForEvent("download");
  await click(name);
  return (await download).path();
}
async function exitPresentation() {
  // A late fullscreenchange from this show would close the next one.
  const exited = p.evaluate(() => {
    if (document.fullscreenElement)
      return new Promise((done) =>
        document.addEventListener("fullscreenchange", () => done(), {
          once: true,
        }),
      );
  });
  await p.keyboard.press("Escape");
  await exited;
  await p.locator(".present").waitFor({ state: "hidden" });
}
try {
  await p.goto(process.argv[2] || "http://localhost:4173/");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.context().setOffline(true);
  await p.reload();
  await click("ファイル");
  await click("新規作成");
  await click("ファイル");
  await click("サンプルを開く");
  const sample = await save("Lamina ファイル");
  await click("ファイル");
  await click("新規作成");
  await p.locator('input[accept*=".lamina"]').setInputFiles(sample);
  await p
    .locator(".sheet")
    .getByText(/ノイズキャンセリング/)
    .waitFor();
  await p.keyboard.press("F5");
  const stage = p.locator(".present");
  await stage.getByText(/ノイズキャンセリング/).waitFor();
  await p.keyboard.press("ArrowRight");
  await stage.getByText(/01.*シミュレーション/).click();
  await running();
  const phase = stage.getByLabel("位相差 (°)");
  assert.equal(await phase.inputValue(), "90");
  assert.equal(await stage.getByLabel("振幅比").inputValue(), "1");
  await canvas.hover();
  await phase.click();
  assert.equal(await phase.inputValue(), "180");
  await stage.getByText(/白い波を消せるか/).click();
  const emphasis = stage.locator('.equation [style*="royalblue"]');
  await stage.locator(".equation").waitFor();
  assert.equal(await emphasis.count(), 0);
  await p.keyboard.press("ArrowRight");
  await emphasis.first().waitFor();
  await p.keyboard.press("ArrowRight");
  await stage.getByText(/振幅比が 1/).waitFor();
  await p.keyboard.press("ArrowRight");
  await stage.locator("table").waitFor();
  assert.equal(await stage.locator(".errorBar").count(), 7);
  await p.keyboard.press("ArrowRight");
  await stage.getByText("式 (1)", { exact: true }).click();
  await stage.locator(".equation").waitFor();
  await exitPresentation();

  await click("ファイル");
  await click("新規作成");
  await p.getByRole("tab", { name: "研究" }).click();
  await click("シミュレーション");
  await running();
  assert.equal(await dialog.getByRole("slider").count(), 3);
  await p.screenshot({ path: "/tmp/sim-editor.png" });
  for (const name of ["非線形振り子", "ローレンツ系", "円運動"]) {
    await dialog.getByLabel("コード例").selectOption(name);
    await running();
  }
  const source = await code.inputValue();
  await code.fill("");
  await code.press("Tab");
  assert.equal(await code.inputValue(), "  ");
  await code.press("Shift+Tab");
  assert.equal(await code.inputValue(), "");
  assert.ok(await insert.isDisabled());
  for (const [line, indent] of [
    ["draw(/* note */ x)", ""],
    ["if (t) /* TODO: frame */ {", "  "],
  ]) {
    await code.fill(line);
    await code.press("End");
    await code.press("Enter");
    assert.equal(await code.inputValue(), line + "\n" + indent);
  }
  await code.fill("if (t > 0) background('#fff');");
  await click("実行");
  await running();
  assert.equal(
    await canvas.evaluate(
      (c) => c.getContext("2d").getImageData(0, 0, 1, 1).data[3],
    ),
    255,
  );
  await code.fill(
    'const x = slider("x", 0, 10, 10, 4); if (x !== 8) throw Error("step"); background("#fff");',
  );
  await click("実行");
  await running();
  assert.equal(
    await dialog.getByRole("slider", { name: "x" }).inputValue(),
    "8",
  );
  await code.fill(
    'slider("角度", 0, 2 * Math.PI, 2 * Math.PI, Math.PI / 2); background("#fff");',
  );
  await click("実行");
  await running();
  await code.fill("while (true) {}");
  assert.ok(await insert.isDisabled());
  await click("実行");
  assert.match(await dialog.getByRole("alert").innerText(), /実行時間/);
  await code.fill("background('#fff');\nmissingFunction();");
  await code.press("Control+Enter");
  assert.match(
    await dialog.getByRole("alert").innerText(),
    /2 行目.*missingFunction/,
  );
  await code.fill(source + "\ntext('custom', 20, 30);");
  await click("実行");
  await running();
  await dialog.getByTitle("一時停止").click();
  await dialog.getByTitle("最初に戻す").click();
  await dialog.getByTitle("コマ送り").click();
  await clock.filter({ hasText: "0.02 s" }).waitFor();
  const original = await canvas.evaluate((c) => c.toDataURL());
  await dialog.getByLabel("半径").press("End");
  await p.waitForFunction(
    (prev) => document.querySelector(".simulation canvas").toDataURL() !== prev,
    original,
  );
  await insert.click();
  const poster = p.locator(".sheet img[alt=シミュレーション]");
  await poster.waitFor();
  assert.equal(await canvas.count(), 0);
  const file = await save("Lamina ファイル");
  const deck = JSON.parse(
    strFromU8(unzipSync(await readFile(file))["presentation.json"]),
  );
  const obj = deck.slides[0].items[0];
  assert.equal(obj.kind, "simulation");
  assert.deepEqual(obj.simulation.values, [230]);
  assert.match(obj.value, /^data:image\/png;base64,/);
  const html = await readFile(await save("HTML スライド"), "utf8");
  assert.ok(html.includes(obj.value));
  assert.ok(!html.includes(obj.simulation.source));
  const pptx = unzipSync(await readFile(await save("PowerPoint（編集可能）")));
  assert.match(strFromU8(pptx["ppt/slides/slide1.xml"]), /<p:pic>/);
  await p.locator('input[accept*=".lamina"]').setInputFiles(file);
  await p.getByText("保存済み", { exact: true }).waitFor();
  await p.reload();
  await poster.dblclick();
  await running();
  assert.equal(await code.inputValue(), obj.simulation.source);
  assert.equal(await dialog.getByLabel("半径").inputValue(), "230");
  await dialog.getByLabel("発表時に自動再生").uncheck();
  await dialog.getByRole("button", { name: "更新", exact: true }).click();
  await p.keyboard.press("F5");
  const player = p.locator(".present .simulation");
  await player.getByLabel("半径").waitFor();
  assert.equal(await clock.innerText(), "0.00 s");
  await player.hover();
  await player.getByTitle("再生", { exact: true }).click();
  await running();
  await player.getByLabel("再生速度").selectOption("2");
  await player.getByLabel("半径").press("Home");
  await p.screenshot({ path: "/tmp/sim-live.png" });
  await canvas.click();
  assert.ok(await player.isVisible());
  await exitPresentation();
  // Dragging a linked canvas still operates the simulation.
  obj.link = "#destination";
  deck.slides.push({
    ...deck.slides[0],
    id: "destination",
    items: [
      {
        ...obj,
        id: "label",
        kind: "text",
        value: "移動先",
        link: undefined,
        simulation: undefined,
      },
    ],
  });
  await p.locator('input[accept*=".lamina"]').setInputFiles({
    name: "linked.lamina.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(deck)),
  });
  await p.locator(".sheet [data-item] .linkFlag").waitFor();
  await p.keyboard.press("F5");
  await running();
  const bounds = await canvas.boundingBox();
  await p.mouse.move(bounds.x + 60, bounds.y + 60);
  await p.mouse.down();
  await p.mouse.move(bounds.x + 160, bounds.y + 90);
  await p.mouse.up();
  assert.ok(await player.isVisible());
  await canvas.click();
  await p.locator(".present").getByText("移動先").waitFor();
  assert.deepEqual(errors, []);
  console.log("Simulation passed");
} finally {
  await browser.close();
}
