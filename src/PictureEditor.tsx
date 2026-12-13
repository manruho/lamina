import { Slider } from "./Slider";
import { shapes, type Preset } from "./shapes";
import { useState, useRef } from "react";
import {
  Check,
  Crop,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  ImagePlus,
  X,
} from "lucide-react";
import type { Item } from "./model";
import { Visual } from "./Visual";
import "./picture.css";
const limit = (v: number) => Math.max(0, Math.min(100, v));
export function PictureEditor({
  source,
  close,
  save,
}: {
  source: Item;
  close: () => void;
  save: (id: string, changes: Partial<Item>) => void;
}) {
  const [original] = useState(source);
  const [draft, update] = useState<Partial<Item>>({});
  const [error, fail] = useState("");
  const [loading, wait] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  const drag = useRef<
    | { x: number; y: number; panX: number; panY: number; w: number; h: number }
    | undefined
  >(undefined);
  const item = { ...original, ...draft },
    zoom = item.imageZoom ?? 1;
  function patch(a: Partial<Item>) {
    update((d) => ({ ...d, ...a }));
  }
  function frame(ratio: number) {
    const w = Math.min(original.w, original.h * ratio),
      h = w / ratio;
    patch({
      w,
      h,
      x: original.x + (original.w - w) / 2,
      y: original.y + (original.h - h) / 2,
      crop: "cover",
    });
  }
  function replace(file: File) {
    if (!/^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(file.type))
      return fail("画像形式を確認してください");
    wait(true);
    fail("");
    const reader = new FileReader();
    const bad = () => {
      fail("画像を読み込めません");
      wait(false);
    };
    reader.onerror = bad;
    reader.onload = async () => {
      const img = new Image();
      img.src = String(reader.result);
      try {
        await img.decode();
        patch({
          value: img.src,
          diagramSource: undefined,
          paperSource: undefined,
          ...(original.paperSource ? { alt: file.name } : {}),
          panX: 50,
          panY: 50,
          imageZoom: 1,
          crop: "cover",
        });
        wait(false);
      } catch {
        bad();
      }
    };
    reader.readAsDataURL(file);
  }
  return (
    <div className="overlay">
      <section
        className="libraryDialog pictureEditor"
        role="dialog"
        aria-label="画像の編集"
      >
        <div className="libraryHeader">
          <Crop />
          <h3>画像の編集</h3>
          <b />
          <button
            title="リセット"
            onClick={() =>
              update({
                mask: undefined,
                crop: "contain",
                imageZoom: 1,
                panX: 50,
                panY: 50,
                brightness: 100,
                contrast: 100,
                saturation: 100,
                flipX: false,
                flipY: false,
              })
            }
          >
            <RotateCcw />
          </button>
          <button onClick={close} title="閉じる">
            <X />
          </button>
          <button
            className="primary"
            disabled={loading}
            onClick={() => save(original.id, draft)}
          >
            <Check />
            適用
          </button>
        </div>
        <div className="photoBody">
          <div className="photoStage">
            <img hidden ref={image} src={item.value} />
            <div
              className="cropFrame"
              style={{
                aspectRatio: item.w + "/" + item.h,
                width:
                  "min(88cqw, " + (88 * item.w) / Math.max(1, item.h) + "cqh)",
              }}
              onPointerDown={(ev) => {
                const rect = ev.currentTarget.getBoundingClientRect(),
                  img = image.current!;
                const ratio = img.naturalWidth / img.naturalHeight;
                if (!Number.isFinite(ratio) || !ratio) return;
                const w =
                    Math.max(rect.width, rect.height * ratio) * zoom -
                    rect.width,
                  h =
                    Math.max(rect.height, rect.width / ratio) * zoom -
                    rect.height;
                drag.current = {
                  x: ev.clientX,
                  y: ev.clientY,
                  panX: item.panX ?? 50,
                  panY: item.panY ?? 50,
                  w,
                  h,
                };
                ev.currentTarget.setPointerCapture(ev.pointerId);
              }}
              onPointerMove={(ev) => {
                const a = drag.current;
                if (!ev.buttons || !a) return;
                patch({
                  crop: "cover",
                  panX:
                    a.w > 1
                      ? limit(
                          a.panX -
                            (((ev.clientX - a.x) * 100) / a.w) *
                              (item.flipX ? -1 : 1),
                        )
                      : 50,
                  panY:
                    a.h > 1
                      ? limit(
                          a.panY -
                            (((ev.clientY - a.y) * 100) / a.h) *
                              (item.flipY ? -1 : 1),
                        )
                      : 50,
                });
              }}
              onPointerUp={() => (drag.current = undefined)}
            >
              <Visual e={item} />
              <div className="thirds" />
            </div>
          </div>
          <div className="photoTools">
            <label className="replacePic">
              <ImagePlus />
              画像を変更
              <input
                aria-label="画像を変更"
                type="file"
                accept="image/*"
                disabled={loading}
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  if (f) replace(f);
                  ev.target.value = "";
                }}
              />
            </label>
            <label>
              図形に合わせて切り抜き
              <select
                aria-label="画像の形"
                value={item.mask ?? ""}
                onChange={(ev) =>
                  patch({
                    mask: (ev.target.value || undefined) as Item["mask"],
                  })
                }
              >
                <option value="">四角形</option>
                <option value="ellipse">楕円</option>
                {(Object.keys(shapes) as Preset[]).map((k) => (
                  <option key={k} value={k}>
                    {shapes[k][0]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              代替テキスト
              <input
                value={item.alt ?? ""}
                onChange={(ev) => patch({ alt: ev.target.value })}
              />
            </label>
            {error && <small role="alert">{error}</small>}
            <div className="row">
              <button
                className={item.crop === "contain" ? "active" : ""}
                onClick={() => patch({ crop: "contain", imageZoom: 1 })}
              >
                全体を表示
              </button>
              <button
                className={item.crop === "cover" ? "active" : ""}
                onClick={() => patch({ crop: "cover" })}
              >
                枠に合わせる
              </button>
            </div>
            <div className="ratioList">
              {[
                [1, 1],
                [4, 3],
                [16, 9],
                [3, 4],
                [9, 16],
              ].map(([w, h]) => (
                <button
                  key={w}
                  onClick={() => frame(w / h)}
                  className={
                    Math.abs(item.w / item.h - w / h) < 0.001 ? "active" : ""
                  }
                >
                  <span
                    style={{
                      aspectRatio: w + "/" + h,
                      width: w >= h ? 24 : (24 * w) / h,
                    }}
                  />
                  {w}∶{h}
                </button>
              ))}
            </div>
            <div className="row">
              <button
                title="水平方向に反転"
                className={item.flipX ? "active" : ""}
                onClick={() => patch({ flipX: !item.flipX })}
              >
                <FlipHorizontal />
              </button>
              <button
                title="垂直方向に反転"
                className={item.flipY ? "active" : ""}
                onClick={() => patch({ flipY: !item.flipY })}
              >
                <FlipVertical />
              </button>
            </div>
            {(
              [
                ["imageZoom", "ズーム"],
                ["brightness", "明るさ"],
                ["contrast", "コントラスト"],
                ["saturation", "彩度"],
              ] as const
            ).map(([k, label]) => {
              const z = k === "imageZoom",
                val = Math.round(z ? zoom * 100 : (item[k] ?? 100));
              return (
                <label className="photoSlider" key={k}>
                  {label}
                  <b />
                  <output>{val}%</output>
                  <Slider
                    aria-label={label}
                    min={z ? 100 : 0}
                    max={z ? 500 : 200}
                    value={val}
                    onChange={(ev) =>
                      patch(
                        z
                          ? { imageZoom: +ev.target.value / 100, crop: "cover" }
                          : { [k]: +ev.target.value },
                      )
                    }
                  />
                </label>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
