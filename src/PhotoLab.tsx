import { useState, useEffect, useRef } from "react";
import { Pipette } from "lucide-react";
import { Dialog } from "./DeckTools";
import { type Item } from "./model";

export async function decodePhoto(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  if (!image.naturalWidth || !image.naturalHeight)
    throw Error("画像を開けません");
  return image;
}

export function photoCanvas(image: HTMLImageElement, limit: number) {
  const ratio = Math.min(
    1,
    limit / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const tones = [
  "元の色",
  "グレースケール",
  "白黒二階調",
  "セピア",
  "色を反転",
  "単色シルエット",
  "濃淡を着色",
];
function rgb(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}
function paintImage(
  canvas: HTMLCanvasElement,
  original: ImageData,
  tone: string,
  tint: string,
  key: string,
  tolerance: number,
) {
  const ctx = canvas.getContext("2d")!;
  const frame = ctx.createImageData(original.width, original.height);
  frame.data.set(original.data);
  const pixels = frame.data;
  const [red, green, blue] = rgb(tint);
  const [kr, kg, kb] = rgb(key);
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2];
    if (
      key &&
      Math.max(Math.abs(r - kr), Math.abs(g - kg), Math.abs(b - kb)) <=
        tolerance
    ) {
      pixels[i + 3] = 0;
      continue;
    }
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    switch (tone) {
      case "グレースケール":
        pixels[i] = pixels[i + 1] = pixels[i + 2] = gray;
        break;
      case "白黒二階調":
        pixels[i] = pixels[i + 1] = pixels[i + 2] = gray >= 128 ? 255 : 0;
        break;
      case "セピア":
        pixels[i] = 0.393 * r + 0.769 * g + 0.189 * b;
        pixels[i + 1] = 0.349 * r + 0.686 * g + 0.168 * b;
        pixels[i + 2] = 0.272 * r + 0.534 * g + 0.131 * b;
        break;
      case "色を反転":
        pixels[i] = 255 - r;
        pixels[i + 1] = 255 - g;
        pixels[i + 2] = 255 - b;
        break;
      case "単色シルエット":
      case "濃淡を着色": {
        const factor = tone === "濃淡を着色" ? gray / 255 : 0;
        pixels[i] = red + (255 - red) * factor;
        pixels[i + 1] = green + (255 - green) * factor;
        pixels[i + 2] = blue + (255 - blue) * factor;
      }
    }
  }
  ctx.putImageData(frame, 0, 0);
}
export function PhotoLab({
  source,
  save,
  close,
}: {
  source: Item;
  save: (data: string) => void;
  close: () => void;
}) {
  const [image, setImage] = useState<HTMLImageElement>();
  const [original, setOriginal] = useState<ImageData>();
  const preview = useRef<HTMLCanvasElement>(null);
  const [key, remove] = useState("");
  const [tolerance, adjust] = useState(12);
  const [tone, select] = useState(tones[0]);
  const [tint, color] = useState("#2156cd");
  const [error, fail] = useState("");
  useEffect(() => {
    let cancelled = false;
    decodePhoto(source.value)
      .then((img) => {
        if (cancelled) return;
        const canvas = photoCanvas(img, 960);
        const ctx = canvas.getContext("2d")!;
        setOriginal(ctx.getImageData(0, 0, canvas.width, canvas.height));
        setImage(img);
      })
      .catch(() => {
        if (!cancelled) fail("画像を読み込めませんでした");
      });
    return () => {
      cancelled = true;
    };
  }, [source.value]);
  useEffect(() => {
    if (preview.current && original)
      paintImage(preview.current, original, tone, tint, key, tolerance);
  }, [original, tone, tint, key, tolerance]);
  function apply() {
    if (!image) return;
    try {
      const canvas = photoCanvas(image, 4096);
      const data = canvas
        .getContext("2d")!
        .getImageData(0, 0, canvas.width, canvas.height);
      paintImage(canvas, data, tone, tint, key, tolerance);
      const result = canvas.toDataURL("image/png");
      if (!result.startsWith("data:image/png")) throw Error();
      save(result);
    } catch {
      fail("画像の変換に失敗しました");
    }
  }
  return (
    <Dialog title="透明色と色調" close={close}>
      <div className="photoLab">
        {original && (
          <canvas
            ref={preview}
            width={original.width}
            height={original.height}
            aria-label="透明にする色を画像から選択"
            onClick={(ev) => {
              const box = ev.currentTarget.getBoundingClientRect();
              const x = Math.min(
                original.width - 1,
                Math.floor(
                  ((ev.clientX - box.left) * original.width) / box.width,
                ),
              );
              const y = Math.min(
                original.height - 1,
                Math.floor(
                  ((ev.clientY - box.top) * original.height) / box.height,
                ),
              );
              const start = (y * original.width + x) * 4;
              const pixel = original.data.slice(start, start + 4);
              if (pixel[3])
                remove(
                  "#" +
                    [...pixel.slice(0, 3)]
                      .map((v) => v.toString(16).padStart(2, "0"))
                      .join(""),
                );
            }}
          />
        )}
      </div>
      <div className="row">
        <label>
          <Pipette size={17} />
          透明色
          <input
            type="color"
            value={key || "#ffffff"}
            onChange={(e) => remove(e.target.value)}
          />
        </label>
        <button onClick={() => remove("#ffffff")}>白を透明に</button>
        <button disabled={!key} onClick={() => remove("")}>
          透過を解除
        </button>
        <label>
          許容差
          <input
            type="range"
            disabled={!key}
            max="120"
            value={tolerance}
            onChange={(e) => adjust(+e.target.value)}
          />
          {tolerance}
        </label>
      </div>
      <div className="row">
        <label>
          色調
          <select value={tone} onChange={(e) => select(e.target.value)}>
            {tones.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        {(tone === "単色シルエット" || tone === "濃淡を着色") && (
          <label>
            着色
            <input
              type="color"
              value={tint}
              onChange={(e) => color(e.target.value)}
            />
          </label>
        )}
      </div>
      <p>
        プレビューをクリックして透明色を選べます。適用すると元画像を静止画の
        PNG（長辺最大 4096 px）に置き換えます。
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <b />
        <button
          className="primary"
          disabled={!image || (!key && tone === tones[0])}
          onClick={apply}
        >
          適用
        </button>
      </div>
    </Dialog>
  );
}
