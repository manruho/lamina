import { hasText } from "./diagram";
import { locked } from "./geometry";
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
import {
  applyMotion,
  ordered,
  Motion,
  timing,
  sequence,
  setEffect,
  replaceTrack,
  track,
  paragraphs,
} from "./motion";
import {
  effects,
  entrances,
  exits,
  emphasis,
  paths,
  curve,
  easing,
  type MotionEffect,
  type Effect,
} from "./effects";
import { category } from "./EffectGallery";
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
function options(group: Partial<typeof effects>, name: string) {
  return (
    <optgroup label={name}>
      {Object.entries(group).map(([key, label]) => (
        <option value={key} key={key}>
          {label}
        </option>
      ))}
    </optgroup>
  );
}
export function EffectSelect({
  value,
  set,
  exit,
}: {
  value: Item["animation"];
  set: (a: Item["animation"]) => void;
  exit?: boolean;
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
      {options(exit ? exits : entrances, exit ? "終了" : "開始")}
      {options(emphasis, "強調")}
      {options(paths, "移動経路")}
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
  const [id, selectTarget] = useState(
    focus ?? plan.cues[0]?.t.id ?? visible[0]?.id,
  );
  const editable = visible.filter((v) => !locked(v));
  const t = editable.find((v) => v.id === id) ?? editable[0];
  const index = t ? (plan.byId.get(t.id)?.index ?? -1) : -1;
  const [selected, selectPart] = useState(0);
  const parts = t ? track(t) : [];
  const part = Math.min(selected, Math.max(0, parts.length - 1));
  const fx = parts[part];
  function pick(id: string, pos = 0) {
    play(false);
    selectTarget(id);
    selectPart(pos);
  }
  const [playing, play] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => play(false), (plan.length + 0.7) * 1000);
    return () => clearTimeout(timer);
  }, [playing, plan.length]);
  function saveTrack(next: MotionEffect[], pos = part) {
    play(false);
    selectPart(pos);
    update(items.map((v) => (v === t ? replaceTrack(v, next) : v)));
  }
  function patch(a: Partial<MotionEffect>) {
    saveTrack(parts.map((p, i) => (i === part ? { ...p, ...a } : p)));
  }
  function remove() {
    saveTrack(
      parts.filter((_, i) => i !== part),
      Math.max(0, part - 1),
    );
  }
  function changeEffect(animation: Effect | undefined) {
    if (!animation) return remove();
    if (!fx) {
      play(false);
      update(setEffect(items, [t.id], animation));
      return;
    }
    const exit = Object.hasOwn(entrances, animation) && (!!fx.exit || part > 0);
    patch({ animation, exit });
  }
  function move(offset: number) {
    if (part > 0) {
      const next = parts.slice();
      next.splice(part + offset, 0, ...next.splice(part, 1));
      saveTrack(next, part + offset);
      return;
    }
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
                  {part > 0 ? (
                    <select
                      aria-label="アニメーション"
                      value={fx.animation}
                      onChange={(ev) => changeEffect(ev.target.value as Effect)}
                    >
                      {options(emphasis, "強調")}
                      {options(paths, "移動経路")}
                      {part === parts.length - 1 && options(exits, "終了")}
                    </select>
                  ) : (
                    <EffectSelect
                      value={fx?.animation}
                      exit={fx?.exit}
                      set={changeEffect}
                    />
                  )}
                  <select
                    aria-label="動作"
                    value={fx?.exit ? "out" : "in"}
                    disabled={
                      !fx ||
                      part > 0 ||
                      parts.length > 1 ||
                      !Object.hasOwn(entrances, fx.animation!)
                    }
                    onChange={(ev) =>
                      patch({ exit: ev.target.value === "out" })
                    }
                  >
                    <option value="in">
                      {fx && !fx.exit ? category(fx) : "開始"}
                    </option>
                    <option value="out">終了</option>
                  </select>
                </div>
                {fx && (
                  <>
                    {part === 0 &&
                      category(fx) === "開始" &&
                      paragraphs(t).length > 0 && (
                        <label>
                          <input
                            type="checkbox"
                            checked={!!fx.byParagraph}
                            onChange={(ev) =>
                              patch({ byParagraph: ev.target.checked })
                            }
                          />
                          段落ごとに表示
                        </label>
                      )}
                    {category(fx) === "移動経路" && (
                      <label>
                        移動幅
                        <input
                          type="range"
                          aria-label="移動幅"
                          min={10}
                          max={720}
                          step={10}
                          value={t.pathDistance ?? 120}
                          onChange={(ev) => {
                            play(false);
                            update(
                              items.map((v) =>
                                v === t
                                  ? {
                                      ...v,
                                      pathDistance: Number(ev.target.value),
                                    }
                                  : v,
                              ),
                            );
                          }}
                        />
                        <output>{t.pathDistance ?? 120} px</output>
                      </label>
                    )}
                    {!parts.at(-1)?.exit && (
                      <select
                        aria-label="効果を追加"
                        value=""
                        onChange={(ev) => {
                          const animation = ev.target.value as Effect;
                          saveTrack(
                            [
                              ...parts,
                              {
                                animation,
                                trigger: "after",
                                exit: Object.hasOwn(entrances, animation),
                              },
                            ],
                            parts.length,
                          );
                        }}
                      >
                        <option value="" disabled>
                          ＋ 効果を追加
                        </option>
                        {options(emphasis, "強調")}
                        {options(paths, "移動経路")}
                        {options(exits, "終了")}
                      </select>
                    )}
                    <select
                      aria-label="開始タイミング"
                      value={fx.trigger ?? "click"}
                      onChange={(ev) =>
                        patch({ trigger: ev.target.value as Item["trigger"] })
                      }
                    >
                      <option value="click">クリック時</option>
                      {part === 0 && (
                        <option value="with">
                          {index ? "直前と同時" : "スライド表示時"}
                        </option>
                      )}
                      <option value="after">
                        {index || part ? "直前の後" : "スライド表示後"}
                      </option>
                    </select>
                    <div className="motionPair">
                      <select
                        aria-label="速度の変化"
                        value={curve(fx)}
                        onChange={(ev) =>
                          patch({
                            easing: ev.target.value as MotionEffect["easing"],
                          })
                        }
                      >
                        {Object.entries(easing).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="繰り返し"
                        value={fx.iterations ?? 1}
                        onChange={(ev) =>
                          patch({ iterations: Number(ev.target.value) })
                        }
                      >
                        {Array.from({ length: 10 }, (_, i) => (
                          <option key={i} value={i + 1}>
                            {i + 1} 回
                          </option>
                        ))}
                      </select>
                    </div>
                    {(["duration", "delay"] as const).map((k) => {
                      const label = k === "duration" ? "継続時間" : "遅延",
                        v = fx[k] ?? (k === "duration" ? 0.45 : 0);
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
                title={part ? "効果の順序を上げる" : "順序を上げる"}
                disabled={
                  part
                    ? part === 1 || fx.exit
                    : index <= 0 || locked(plan.cues[index - 1].t)
                }
                onClick={() => move(-1)}
              >
                <ArrowUp />
              </button>
              <button
                title={part ? "効果の順序を下げる" : "順序を下げる"}
                disabled={
                  part
                    ? part === parts.length - 1 || parts[part + 1].exit
                    : index < 0 ||
                      index === plan.cues.length - 1 ||
                      locked(plan.cues[index + 1].t)
                }
                onClick={() => move(1)}
              >
                <ArrowDown />
              </button>
              <button title="効果を解除" disabled={index < 0} onClick={remove}>
                <Trash2 />
              </button>
            </div>
            <div className="motionList">
              {plan.cues.map((c) =>
                c.parts.map((p, i) => (
                  <button
                    key={c.t.id + ":" + i}
                    disabled={locked(c.t)}
                    className={
                      (c.t === t && i === part ? "active " : "") +
                      (i ? "followUp" : "")
                    }
                    onClick={() => pick(c.t.id, i)}
                  >
                    <strong>
                      {p.click || "▶"}
                      {p.lines.length > 0 && "–" + p.lines.at(-1)!.click}
                    </strong>
                    {p.fx.trigger === "after" ? (
                      <Timer />
                    ) : p.fx.trigger === "with" ? (
                      <Link2 />
                    ) : (
                      <MousePointerClick />
                    )}
                    <span>{name(c.t)}</span>
                    <small className={p.fx.exit ? "out" : ""}>
                      {category(p.fx)}・
                      {p.fx.exit
                        ? exits[p.fx.animation as keyof typeof exits]
                        : effects[p.fx.animation!]}
                    </small>
                    <i
                      style={{
                        left: (100 * p.preview) / plan.length + "%",
                        width: (100 * p.duration) / plan.length + "%",
                      }}
                    />
                  </button>
                )),
              )}
              {!plan.cues.length && <small>効果なし</small>}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
