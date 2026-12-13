import { hasText } from "./diagram";
import { locked } from "./geometry";
import { applyMotion, ordered } from "./motion";
import { useState, useEffect } from "react";
import {
  ArrowUp,
  ArrowDown,
  Play,
  Square,
  Check,
  X,
  MousePointerClick,
  Timer,
  Link2,
  Trash2,
  Sparkles,
} from "lucide-react";
import { type Item, type Slide } from "./model";
import { Motion, effects, timing, sequence, setEffect } from "./motion";
import { Render, Visual, style } from "./Visual";
import "./timeline.css";
type Props = {
  s: Slide;
  width: number;
  behind: Item[];
  focus?: string;
  close: () => void;
  apply: (items: Item[]) => void;
};
export function EffectSelect({
  value,
  set,
}: {
  value: Item["animation"];
  set: (a: Item["animation"]) => void;
}) {
  return (
    <select
      aria-label="アニメーション"
      value={value ?? ""}
      onChange={(ev) =>
        set((ev.target.value as Item["animation"]) || undefined)
      }
    >
      <option value="">なし</option>
      {Object.entries(effects).map(([key, label]) => (
        <option value={key} key={key}>
          {label}
        </option>
      ))}
    </select>
  );
}
const labels = {
  text: "テキスト",
  image: "画像",
  rect: "図形",
  video: "動画",
  simulation: "シミュレーション",
  audio: "音声",
  wave: "波",
  ellipse: "楕円",
  line: "直線",
  arrow: "矢印",
  math: "数式",
  table: "表",
  chart: "グラフ",
};
function name(t: Item) {
  return (hasText(t) || t.kind === "math") && t.value
    ? t.value.slice(0, 40)
    : labels[t.kind];
}
export function Timeline({ s, width, behind, focus, close, apply }: Props) {
  const [initial] = useState(s.items);
  const [items, update] = useState(initial);
  const page = { ...s, items };
  const plan = timing(page);
  const visible = items.filter((t) => !t.hidden);
  const [id, pick] = useState(focus ?? plan.cues[0]?.t.id ?? visible[0]?.id);
  const editable = visible.filter((v) => !locked(v));
  const t = editable.find((v) => v.id === id) ?? editable[0];
  const index = t ? (plan.byId.get(t.id)?.index ?? -1) : -1;
  const [playing, play] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => play(false), (plan.length + 0.7) * 1000);
    return () => clearTimeout(timer);
  }, [playing, plan.length]);
  function patch(a: Partial<Item>) {
    play(false);
    update(items.map((v) => (v === t ? { ...v, ...a } : v)));
  }
  function move(offset: number) {
    const order = plan.cues.map((c) => c.t.id);
    order.splice(index + offset, 0, ...order.splice(index, 1));
    play(false);
    let next = 0;
    const full = ordered(items).map((v) => (v.hidden ? v.id : order[next++]));
    update(sequence(items, full));
  }
  return (
    <div className="overlay">
      <section
        className="libraryDialog timeline"
        role="dialog"
        aria-label="アニメーションの順序"
      >
        <div className="libraryHeader">
          <Sparkles />
          <h3>アニメーション</h3>
          <b />
          <button
            disabled={!plan.cues.length}
            title={playing ? "停止" : "プレビュー"}
            onClick={() => play(!playing)}
          >
            {playing ? <Square /> : <Play />}
            <span>{playing ? "停止" : "プレビュー"}</span>
          </button>
          <button title="キャンセル" onClick={close}>
            <X />
          </button>
          <button
            className="primary"
            onClick={() =>
              items === initial ? close() : apply(applyMotion(s.items, items))
            }
          >
            <Check />
            完了
          </button>
        </div>
        <div className="timelineBody">
          <div className="motionStage">
            <div
              className="motionCanvas"
              style={{ aspectRatio: width + "/720", background: s.bg }}
            >
              <div
                className="paper"
                style={{
                  width,
                  transform: "scale(calc(100cqw / " + width + "px))",
                }}
              >
                <Render s={{ ...s, items: behind }} />
                {playing ? (
                  <Motion s={page} />
                ) : (
                  visible.map((v) => (
                    <div
                      key={v.id}
                      className={
                        "element motionTarget " +
                        (t === v ? "motionChosen" : "")
                      }
                      style={{
                        ...style(v),
                        pointerEvents: locked(v) ? "none" : undefined,
                      }}
                      onClick={() => !locked(v) && pick(v.id)}
                    >
                      <Visual e={v} />
                    </div>
                  ))
                )}
              </div>
              {playing && (
                <div
                  className="playhead"
                  style={{ animationDuration: plan.length + "s" }}
                />
              )}
            </div>
          </div>
          <div className="motionEditor">
            {t && (
              <div className="motionSettings">
                <select
                  aria-label="対象オブジェクト"
                  value={t.id}
                  onChange={(ev) => {
                    play(false);
                    pick(ev.target.value);
                  }}
                >
                  {visible.map((v, i) => (
                    <option value={v.id} key={v.id} disabled={locked(v)}>
                      {i + 1}. {name(v)}
                    </option>
                  ))}
                </select>
                <div className="motionPair">
                  <EffectSelect
                    value={t.animation}
                    set={(animation) => {
                      play(false);
                      update(setEffect(items, [t.id], animation));
                    }}
                  />
                  <select
                    aria-label="動作"
                    value={t.exit ? "out" : "in"}
                    onChange={(ev) =>
                      patch({ exit: ev.target.value === "out" })
                    }
                    disabled={!t.animation}
                  >
                    <option value="in">開始</option>
                    <option value="out">終了</option>
                  </select>
                </div>
                {t.animation && (
                  <>
                    <select
                      aria-label="開始タイミング"
                      value={t.trigger ?? "click"}
                      onChange={(ev) =>
                        patch({ trigger: ev.target.value as Item["trigger"] })
                      }
                    >
                      <option value="click">クリック時</option>
                      <option value="with">
                        {index ? "直前と同時" : "スライド表示時"}
                      </option>
                      <option value="after">
                        {index ? "直前の後" : "スライド表示後"}
                      </option>
                    </select>
                    {(["duration", "delay"] as const).map((k) => {
                      const label = k === "duration" ? "継続時間" : "遅延",
                        v = t[k] ?? (k === "duration" ? 0.45 : 0);
                      return (
                        <label key={k}>
                          {label}
                          <input
                            aria-label={label}
                            type="range"
                            min={k === "duration" ? 0.05 : 0}
                            max={k === "duration" ? 5 : 10}
                            step=".05"
                            value={v}
                            onChange={(ev) =>
                              patch({ [k]: Number(ev.target.value) })
                            }
                          />
                          <output>{v.toFixed(2)} 秒</output>
                        </label>
                      );
                    })}
                  </>
                )}
              </div>
            )}
            <div className="motionListBar">
              再生順
              <b />
              <button
                title="順序を上げる"
                disabled={index <= 0 || locked(plan.cues[index - 1].t)}
                onClick={() => move(-1)}
              >
                <ArrowUp />
              </button>
              <button
                title="順序を下げる"
                disabled={
                  index < 0 ||
                  index === plan.cues.length - 1 ||
                  locked(plan.cues[index + 1].t)
                }
                onClick={() => move(1)}
              >
                <ArrowDown />
              </button>
              <button
                title="効果を解除"
                disabled={index < 0}
                onClick={() =>
                  patch({
                    animation: undefined,
                    cue: undefined,
                    trigger: undefined,
                    delay: undefined,
                    duration: undefined,
                    exit: undefined,
                  })
                }
              >
                <Trash2 />
              </button>
            </div>
            <div className="motionList">
              {plan.cues.map((c) => (
                <button
                  key={c.t.id}
                  disabled={locked(c.t)}
                  className={c.t === t ? "active" : ""}
                  onClick={() => {
                    play(false);
                    pick(c.t.id);
                  }}
                >
                  <strong>{c.click || "▶"}</strong>
                  {c.t.trigger === "after" ? (
                    <Timer />
                  ) : c.t.trigger === "with" ? (
                    <Link2 />
                  ) : (
                    <MousePointerClick />
                  )}
                  <span>{name(c.t)}</span>
                  <small className={c.t.exit ? "out" : ""}>
                    {effects[c.t.animation!]}
                  </small>
                  <i
                    style={{
                      left: (100 * c.preview) / plan.length + "%",
                      width: (100 * c.duration) / plan.length + "%",
                    }}
                  />
                </button>
              ))}
              {!plan.cues.length && <small>効果なし</small>}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
