import { useState, type CSSProperties } from "react";
import * as I from "lucide-react";
import {
  emphasis,
  entrances,
  exits,
  paths,
  transitions,
  keyframes,
  type MotionEffect,
  type Effect,
} from "./effects";
import "./effectGallery.css";

const groups = {
  開始: entrances,
  強調: emphasis,
  移動経路: paths,
  終了: exits,
  画面切り替え: transitions,
};
type Group = keyof typeof groups;
const colors = {
  開始: "#158354",
  強調: "#b96808",
  移動経路: "#2560cb",
  終了: "#c24035",
  画面切り替え: "#6949bd",
};
const icons: Record<Effect, I.LucideIcon> = {
  fade: I.Blend,
  slide: I.ArrowLeftFromLine,
  zoom: I.ZoomIn,
  wipe: I.PanelLeft,
  rise: I.ArrowUpFromLine,
  drop: I.ArrowDownToLine,
  twirl: I.RotateCw,
  iris: I.Circle,
  turn: I.FlipHorizontal2,
  appear: I.Sparkle,
  flyLeft: I.ArrowRightFromLine,
  flyUp: I.ArrowBigUp,
  flyDown: I.ArrowBigDown,
  wipeLeft: I.PanelRight,
  wipeUp: I.PanelBottom,
  wipeDown: I.PanelTop,
  splitH: I.UnfoldHorizontal,
  splitV: I.UnfoldVertical,
  box: I.Square,
  diamond: I.Diamond,
  cross: I.Cross,
  blinds: I.Blinds,
  wedge: I.ChartPie,
  wheel: I.LoaderPinwheel,
  bounce: I.Baseline,
  stretch: I.MoveHorizontal,
  fold: I.FoldVertical,
  roll: I.Disc3,
  swingIn: I.Orbit,
  focusIn: I.Focus,
  shrinkIn: I.ZoomOut,
  pulse: I.Activity,
  grow: I.Maximize2,
  dip: I.Minimize2,
  spin: I.RefreshCw,
  seesaw: I.Scale,
  teeter: I.Waves,
  shake: I.Vibrate,
  hop: I.ChevronsUp,
  jelly: I.Squircle,
  blink: I.Sun,
  light: I.SunMedium,
  shade: I.Moon,
  grayscale: I.Contrast,
  glow: I.Sparkles,
  shadowPulse: I.Layers,
  lift: I.Layers2,
  right: I.ArrowRight,
  left: I.ArrowLeft,
  up: I.ArrowUp,
  down: I.ArrowDown,
  diagonal: I.ArrowUpRight,
  orbit: I.Orbit,
  rectangle: I.RectangleHorizontal,
  triangle: I.Triangle,
  zigzag: I.ChartNoAxesCombined,
  wavePath: I.Waves,
  arc: I.Rainbow,
  figureEight: I.Infinity,
};
export function category(fx: MotionEffect): Group {
  if (fx.exit) return "終了";
  if (fx.animation && Object.hasOwn(emphasis, fx.animation)) return "強調";
  if (fx.animation && Object.hasOwn(paths, fx.animation)) return "移動経路";
  return "開始";
}

export function EffectGallery({
  fx,
  mode,
  close,
  apply,
}: {
  fx?: MotionEffect;
  mode: "replace" | "append" | "transition";
  close: () => void;
  apply: (key: Effect, exit: boolean) => void;
}) {
  const options: Group[] =
    mode === "transition"
      ? ["画面切り替え"]
      : mode === "append"
        ? ["強調", "移動経路", "終了"]
        : ["開始", "強調", "移動経路", "終了"];
  const [group, choose] = useState<Group>(
    mode === "replace" && fx ? category(fx) : options[0],
  );
  const [preview, play] = useState<Effect>();
  const title =
    mode === "append"
      ? "アニメーションの追加"
      : mode === "transition"
        ? "画面切り替えの効果"
        : "アニメーションの効果";
  return (
    <div
      className="overlay"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) close();
      }}
    >
      <section
        role="dialog"
        aria-label={title}
        className="libraryDialog fxGallery"
        style={{ "--fx": colors[group] } as CSSProperties}
      >
        <div className="libraryHeader">
          <I.Sparkles />
          <h3>{title}</h3>
          <b />
          <button title="閉じる" onClick={close}>
            <I.X />
          </button>
        </div>
        {options.length > 1 && (
          <div className="fxCategories">
            {options.map((name) => (
              <button
                key={name}
                aria-pressed={group === name}
                onClick={() => choose(name)}
                style={{ "--fx": colors[name] } as CSSProperties}
              >
                {name}
                <small>{Object.keys(groups[name]).length}</small>
              </button>
            ))}
          </div>
        )}
        <div className="fxGrid" key={group}>
          {Object.entries(groups[group]).map(([id, label]) => {
            const key = id as Effect;
            const Icon = icons[key];
            return (
              <button
                key={key}
                aria-pressed={
                  fx?.animation === key && !!fx.exit === (group === "終了")
                }
                onMouseEnter={() => play(key)}
                onMouseLeave={() => play(undefined)}
                onFocus={() => play(key)}
                onBlur={() => play(undefined)}
                onClick={() => apply(key, group === "終了")}
              >
                <span
                  className="fxDemo"
                  style={
                    preview === key
                      ? {
                          animationName: keyframes(key),
                          animationDirection:
                            group === "終了" ? "reverse" : "normal",
                        }
                      : undefined
                  }
                >
                  <Icon />
                </span>
                {label}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
