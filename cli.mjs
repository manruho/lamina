import { preview } from "vite";
import { chromium } from "playwright";
import { extname, resolve } from "node:path";
import { access, writeFile } from "node:fs/promises";

const [input, output] = process.argv.slice(2);
const targets = new Map([
  [".json", "JSON（Git 用）"],
  [".html", "HTML スライド"],
  [".lamina", "Lamina ファイル"],
]);
const suffix = extname(output ?? "").toLowerCase();
if (
  !/\.(md|lamina|json)$/i.test(input ?? "") ||
  (!targets.has(suffix) && suffix !== ".pdf") ||
  resolve(input) === resolve(output)
) {
  console.error(
    "npm run export -- input.{md,lamina,json} output.{pdf,html,json,lamina}",
  );
  process.exit(1);
}

await access(input);
await access("dist/index.html");
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({ serviceWorkers: "block" });
  const url = server.resolvedUrls.local[0];
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === new URL(url).origin
      ? route.continue()
      : route.abort(),
  );
  await page.goto(url);
  const print = page.locator(".print");
  const before = await print.getAttribute("data-deck");
  await page.locator('input[accept*=".lamina"]').setInputFiles(input);
  await page.waitForFunction(
    (id) =>
      document.querySelector(".print").dataset.deck !== id ||
      document.querySelector(".toast"),
    before,
  );
  if ((await print.getAttribute("data-deck")) === before)
    throw Error("資料を開けませんでした");
  const error = await print.getAttribute("data-error");
  if (error) throw Error(error);
  if (suffix === ".pdf") {
    await page.emulateMedia({ media: "print" });
    await page.evaluate(async () => {
      await Promise.all(
        Array.from(document.querySelectorAll(".print img"), (img) =>
          img.decode(),
        ),
      );
      await document.fonts.ready;
    });
    const pdf = await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
    });
    await writeFile(output, pdf);
  } else {
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await click("書き出し");
    const file = page.waitForEvent("download");
    await click(targets.get(suffix));
    await (await file).saveAs(output);
  }
} finally {
  await browser?.close();
  await server.close();
}
