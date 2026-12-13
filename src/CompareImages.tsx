import { useEffect, useState, useRef } from "react";
import { item, uid, type Region, type Item } from "./model";
import { Dialog } from "./DeckTools";
import { decodePhoto } from "./PhotoLab";
import { RegionPicker } from "./RegionPicker";

const whole = { x: 0, y: 0, w: 1, h: 1 };
function panel(
  image: HTMLImageElement,
  area: Region,
  outline: Region | undefined,
  microns: number,
  bar: number,
) {
  const sw = image.naturalWidth * area.w,
    sh = image.naturalHeight * area.h;
  const factor = Math.min(1, 2048 / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * factor));
  canvas.height = Math.max(1, Math.round(sh * factor));
  const ctx = canvas.getContext("2d")!;
  const w = canvas.width,
    h = canvas.height;
  ctx.drawImage(
    image,
    image.naturalWidth * area.x,
    image.naturalHeight * area.y,
    sw,
    sh,
    0,
    0,
    w,
    h,
  );
  if (outline) {
    ctx.strokeStyle = "#ffbd31";
    ctx.lineWidth = Math.max(1, w / 120);
    ctx.strokeRect(w * outline.x, h * outline.y, w * outline.w, h * outline.h);
  }
  if (microns > 0) {
    const length = (w * bar) / (microns * sw);
    const unit = Math.min(w, h) / 16;
    const text = bar + " µm";
    ctx.font = "bold " + unit + "px sans-serif";
    const background = Math.max(length, ctx.measureText(text).width) + unit;
    ctx.fillStyle = "#000a";
    ctx.fillRect(w - background, h - unit * 2.2, background, unit * 2.2);
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.fillText(text, w - background / 2, h - unit);
    ctx.fillRect(
      w - background / 2 - length / 2,
      h - unit * 0.7,
      length,
      unit * 0.25,
    );
  }
  return canvas.toDataURL();
}

export function CompareImages({
  width,
  save,
  close,
  color,
}: {
  width: number;
  save: (items: Item[]) => void;
  close: () => void;
  color: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [images, load] = useState<HTMLImageElement[]>([]);
  const [labels, rename] = useState<string[]>([]);
  const [region, select] = useState<Region>();
  const [microns, calibrate] = useState("");
  const [bar, measure] = useState("10");
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const [active, view] = useState(0);
  useEffect(
    () => () => images.forEach((img) => URL.revokeObjectURL(img.src)),
    [images],
  );
  async function read(files: File[]) {
    if (files.length < 2 || files.length > 4) {
      warn("画像を2〜4枚選んでください。");
      return;
    }
    calibrate("");
    const urls = files.map((file) => URL.createObjectURL(file));
    wait(true);
    warn("");
    load([]);
    view(0);
    select(undefined);
    try {
      const next = await Promise.all(urls.map(decodePhoto));
      if (
        !input.current ||
        next.some(
          (v) =>
            v.naturalWidth !== next[0].naturalWidth ||
            v.naturalHeight !== next[0].naturalHeight,
        )
      )
        throw Error();
      load(next);
      rename(
        files.map((file) => file.name.replace(/\.[^.]+$/, "").slice(0, 18)),
      );
    } catch {
      urls.forEach((url) => URL.revokeObjectURL(url));
      warn("同じピクセル寸法のPNG・JPEG・WebP画像を選んでください。");
    } finally {
      wait(false);
    }
  }
  const first = images[0];
  const invalid =
    first &&
    !!microns &&
    (!(+microns > 0) ||
      !(+bar > 0) ||
      +bar > first.naturalWidth * (region?.w ?? 1) * +microns * 0.85);
  function build() {
    const gap = 16;
    const box = (width - 120 - gap * (images.length - 1)) / images.length;
    const result: Item[] = [];
    for (const [i, img] of images.entries()) {
      const x = 60 + i * (box + gap);
      const tag = String.fromCharCode(65 + i) + "  " + labels[i];
      const group = uid();
      result.push({
        ...item("text", x, 74, box, 68, tag, 22, color, true),
        group,
        inlineTex: false,
      });
      for (const [j, area] of (region ? [whole, region] : [whole]).entries()) {
        const value = panel(img, area, j ? undefined : region, +microns, +bar);
        const image = item(
          "image",
          x,
          150 + j * 265,
          box,
          region ? 245 : 500,
          value,
        );
        result.push({
          ...image,
          group,
          alt: tag + (j ? " 拡大図" : ""),
          crop: "contain",
        });
      }
    }
    save(result);
  }
  return (
    <Dialog title="実験画像の比較" close={close}>
      <div className="labGrid">
        <div className="labView">
          {first ? (
            <RegionPicker
              src={images[active].src}
              region={region}
              select={select}
            />
          ) : (
            <p>同じピクセル寸法の画像を2〜4枚選んでください。</p>
          )}
        </div>
        <div className="labControls">
          <label>
            比較画像
            <input
              ref={input}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              disabled={busy}
              onChange={(ev) => {
                if (ev.target.files?.length)
                  void read(Array.from(ev.target.files));
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          {!!first && (
            <>
              <p>ドラッグした範囲を全画像で拡大し、下段に並べます。</p>
              {labels.map((v, i) => (
                <div key={i} className="labActions">
                  <button
                    className={active === i ? "active" : ""}
                    onClick={() => view(i)}
                  >
                    {String.fromCharCode(65 + i)}
                  </button>
                  <input
                    style={{ flex: 1 }}
                    aria-label={"画像名 " + (i + 1)}
                    value={v}
                    onChange={(ev) =>
                      rename(
                        labels.map((a, j) => (j === i ? ev.target.value : a)),
                      )
                    }
                  />
                </div>
              ))}
              {region && (
                <button onClick={() => select(undefined)}>
                  拡大範囲を解除
                </button>
              )}
              <label>
                全画像共通の縮尺（µm/px）
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="空欄でバーなし"
                  value={microns}
                  onChange={(ev) => calibrate(ev.target.value)}
                />
              </label>
              {microns && (
                <label>
                  バーの長さ（µm）
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={bar}
                    onChange={(ev) => measure(ev.target.value)}
                  />
                </label>
              )}
              {invalid && (
                <p role="alert">
                  縮尺と長さには正の値を入力し、バーを表示範囲の85%以内にしてください。
                </p>
              )}
            </>
          )}
        </div>
      </div>
      <div className="dialogActions">
        <small>ラベルは挿入後も編集できます</small>
        <button
          className="primary"
          disabled={!first || !!error || invalid || busy}
          onClick={build}
        >
          比較図を挿入
        </button>
      </div>
    </Dialog>
  );
}
