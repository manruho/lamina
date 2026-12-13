import variant from "@jitl/quickjs-singlefile-browser-release-sync";
import { newQuickJSWASMModuleFromVariant } from "quickjs-emscripten-core";
import { width, height, type FrameRequest, type Slider } from "./simulation";

// Only QuickJS evaluates the slide source. No browser objects or host
// functions are exposed to the script. Each player owns one disposable worker.
const engine = newQuickJSWASMModuleFromVariant(variant);
const surface = new OffscreenCanvas(width, height);
const ctx = surface.getContext("2d")!;

const prelude = `
    (() => {
      "use strict";
      const width = ${width}, height = ${height}, state = {};
      return input => {
        const {t, dt, pointer, values} = JSON.parse(input);
        const commands = [], sliders = [];
        function slider(label, min, max, initial, step = 1) {
          // Snap to the range input's step grid, including a non-aligned maximum.
          const raw = values[sliders.length] ?? initial;
          const units = x => Number(((x - min) / step).toPrecision(15));
          const last = Math.floor(units(max));
          const index = Math.max(0, Math.min(last, Math.round(units(raw))));
          const snapped = Number((min + step * index).toPrecision(15));
          const value = Math.min(max, Math.max(min, snapped));
          sliders.push({ label, min, max, step, value });
          return value;
        }
        const background = color => commands.push(["background", color]);
        const circle = (x,y,r,color) => commands.push(["circle",color,x,y,r]);
        const rect = (x,y,w,h,color) => commands.push(["rect",color,x,y,w,h]);
        const line = (x,y,u,v,color,w=2) => commands.push(["path",color,w,x,y,u,v]);
        const path = (points,color,w=2) => commands.push(["path",color,w,...points.flat()]);
        const text = (s,x,y,color="#172543",size=24) => commands.push(["text",color,x,y,size,String(s)]);
        function draw() {
`;
const offset = prelude.split("\n").length - 1;

async function compile(source: string) {
  const vm = (await engine).newContext();
  vm.runtime.setMemoryLimit(12 * 1024 * 1024);
  vm.runtime.setMaxStackSize(512 * 1024);
  let deadline = performance.now() + 200;
  vm.runtime.setInterruptHandler(() => performance.now() > deadline);
  const frame = vm.unwrapResult(
    vm.evalCode(
      `${prelude}${source}
        }
        draw();
        return JSON.stringify({commands, sliders});
      };
    })()
  `,
      "animation.js",
      { type: "global" },
    ),
  );
  return (input: FrameRequest) => {
    deadline = performance.now() + 80;
    const arg = vm.newString(JSON.stringify(input));
    const result = vm.callFunction(frame, vm.undefined, arg);
    arg.dispose();
    const output = vm.unwrapResult(result);
    try {
      if (vm.typeof(output) !== "string")
        throw Error("描画結果を確認してください");
      const json = vm.getString(output);
      if (json.length > 500000) throw Error("1コマの描画量が多すぎます");
      return JSON.parse(json);
    } finally {
      output.dispose();
    }
  };
}

function slidersFor(data: Slider[]) {
  if (
    !Array.isArray(data) ||
    data.length > 3 ||
    !data.every(
      (s) =>
        typeof s?.label === "string" &&
        s.label.length <= 24 &&
        [s.min, s.max, s.step, s.value].every(Number.isFinite) &&
        s.min < s.max &&
        s.step > 0 &&
        s.min <= s.value &&
        s.value <= s.max,
    )
  )
    throw Error(
      "slider は3個まで。名前・最小値・最大値・初期値・刻み幅を確認してください",
    );
  return data;
}

// The drawing format is untrusted, including commands returned by imported decks.
function render(commands: unknown[]) {
  if (!Array.isArray(commands)) throw Error("描画命令を確認してください");
  if (commands.length > 5000) throw Error("1コマの描画は5000命令までです");
  ctx.reset();
  ctx.lineJoin = ctx.lineCap = "round";
  for (const command of commands) {
    if (!Array.isArray(command)) throw Error("描画命令を確認してください");
    const [op, color, ...args] = command;
    const label = op === "text" ? args.pop() : "";
    if (
      typeof color !== "string" ||
      color.length > 100 ||
      !args.every((v) => Number.isFinite(v) && Math.abs(v) <= 100000)
    )
      throw Error("色と座標を確認してください");
    const [x, y, a, b] = args;
    ctx.fillStyle = color;
    switch (op) {
      case "background":
        ctx.fillRect(0, 0, width, height);
        break;
      case "rect":
        if (args.length !== 4) throw Error("rect の引数を確認してください");
        ctx.fillRect(x, y, a, b);
        break;
      case "circle":
        if (args.length !== 3 || a < 0)
          throw Error("circle の半径を確認してください");
        ctx.beginPath();
        ctx.arc(x, y, a, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "text":
        if (
          args.length !== 3 ||
          a <= 0 ||
          a > 240 ||
          typeof label !== "string" ||
          label.length > 500
        )
          throw Error("text の文字列とサイズを確認してください");
        ctx.font = a + "px sans-serif";
        ctx.fillText(label, x, y);
        break;
      case "path":
        if (args.length < 5 || args.length % 2 !== 1 || x <= 0 || x > 200)
          throw Error("線の太さと点列を確認してください");
        ctx.strokeStyle = color;
        ctx.lineWidth = x;
        ctx.beginPath();
        ctx.moveTo(y, a);
        for (let i = 3; i < args.length; i += 2)
          ctx.lineTo(args[i], args[i + 1]);
        ctx.stroke();
        break;
      default:
        throw Error("未対応の描画命令です");
    }
  }
}

let run: Awaited<ReturnType<typeof compile>>;
self.onmessage = async ({ data }: MessageEvent<FrameRequest>) => {
  try {
    const { source, ...input } = data;
    if (source !== undefined) run = await compile(source);
    const result = run(input);
    const sliders = slidersFor(result.sliders);
    render(result.commands);
    const image = surface.transferToImageBitmap();
    self.postMessage({ image, sliders }, { transfer: [image] });
  } catch (error) {
    const message = String(error).slice(0, 300);
    const match =
      error instanceof Error && error.stack?.match(/animation\.js:(\d+)/);
    const line = match ? Number(match[1]) - offset : 0;
    self.postMessage({
      error: message.includes("interrupted")
        ? "実行時間を超えました。ループや計算量を確認してください"
        : (line > 0 ? line + " 行目 · " : "") + message,
    });
  }
};
