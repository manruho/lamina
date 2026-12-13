export const classic = {
  fade: "フェード",
  slide: "スライド",
  zoom: "ズーム",
  wipe: "ワイプ",
  rise: "浮き上がる",
  drop: "落下",
  twirl: "回転",
  iris: "円形",
  turn: "反転",
};

export const entrances = {
  ...classic,
  appear: "出現",
  flyLeft: "左から飛び込み",
  flyUp: "下から飛び込み",
  flyDown: "上から飛び込み",
  wipeLeft: "左へワイプ",
  wipeUp: "上へワイプ",
  wipeDown: "下へワイプ",
  splitH: "左右に分割",
  splitV: "上下に分割",
  box: "ボックス",
  diamond: "ひし形",
  cross: "十字",
  blinds: "ブラインド",
  wedge: "くさび",
  wheel: "ホイール",
  bounce: "バウンド",
  stretch: "引き伸ばし",
  fold: "折りたたみ",
  roll: "転がり",
  swingIn: "振り下ろし",
  focusIn: "ぼかし",
  shrinkIn: "縮小して登場",
};

export const exits = {
  ...entrances,
  appear: "消失",
  slide: "右へスライド",
  flyLeft: "左へ飛び出し",
  flyUp: "下へ飛び出し",
  flyDown: "上へ飛び出し",
  wipe: "左へワイプ",
  wipeLeft: "右へワイプ",
  wipeUp: "下へワイプ",
  wipeDown: "上へワイプ",
  rise: "沈み込む",
  drop: "上昇",
  shrinkIn: "拡大して退場",
  swingIn: "振り上げる",
};
export const transitions = {
  ...classic,
  wipeLeft: entrances.wipeLeft,
  wipeUp: entrances.wipeUp,
  wipeDown: entrances.wipeDown,
  splitH: entrances.splitH,
  splitV: entrances.splitV,
  box: entrances.box,
  diamond: entrances.diamond,
  cross: entrances.cross,
  blinds: entrances.blinds,
  wedge: entrances.wedge,
  wheel: entrances.wheel,
  fold: entrances.fold,
  focusIn: entrances.focusIn,
};

export function transitionKey(label: string) {
  return (Object.keys(transitions) as (keyof typeof transitions)[]).find(
    (key) => transitions[key] === label,
  );
}

export const emphasis = {
  pulse: "パルス",
  grow: "拡大と縮小",
  dip: "縮小と拡大",
  spin: "一回転",
  seesaw: "シーソー",
  teeter: "ゆらぎ",
  shake: "左右に振動",
  hop: "ジャンプ",
  jelly: "ゼリー",
  blink: "点滅",
  light: "明るくする",
  shade: "暗くする",
  grayscale: "モノクロ",
  glow: "光彩",
  shadowPulse: "影を強調",
  lift: "持ち上げる",
};

// Each path ends back at the original position so later cues share the same anchor.
export const paths = {
  right: "右へ往復",
  left: "左へ往復",
  up: "上へ往復",
  down: "下へ往復",
  diagonal: "斜めに往復",
  orbit: "円軌道",
  rectangle: "四角形",
  triangle: "三角形",
  zigzag: "ジグザグ",
  wavePath: "波形",
  arc: "アーチ",
  figureEight: "8の字",
};

export const effects = { ...entrances, ...emphasis, ...paths };
export type Effect = keyof typeof effects;
export const easing = {
  "ease-out": "減速",
  "ease-in": "加速",
  "ease-in-out": "加速・減速",
  linear: "一定",
  ease: "標準",
};
export type MotionEffect = {
  animation?: Effect;
  trigger?: "click" | "with" | "after";
  delay?: number;
  duration?: number;
  exit?: boolean;
  iterations?: number;
  byParagraph?: boolean;
  easing?: keyof typeof easing;
};
export function enters(fx: MotionEffect) {
  return !!fx.animation && !fx.exit && Object.hasOwn(entrances, fx.animation);
}
export function validEffect(fx: MotionEffect) {
  return (
    fx &&
    typeof fx === "object" &&
    (fx.animation === undefined ||
      (typeof fx.animation === "string" &&
        Object.hasOwn(effects, fx.animation))) &&
    (fx.trigger === undefined ||
      ["click", "with", "after"].includes(fx.trigger)) &&
    (fx.duration === undefined ||
      (Number.isFinite(fx.duration) && fx.duration > 0 && fx.duration <= 5)) &&
    (fx.delay === undefined ||
      (Number.isFinite(fx.delay) && fx.delay >= 0 && fx.delay <= 10)) &&
    (fx.exit === undefined || typeof fx.exit === "boolean") &&
    (!fx.exit || !fx.animation || Object.hasOwn(entrances, fx.animation)) &&
    (fx.byParagraph === undefined || typeof fx.byParagraph === "boolean") &&
    (fx.iterations === undefined ||
      (Number.isInteger(fx.iterations) &&
        fx.iterations >= 1 &&
        fx.iterations <= 10)) &&
    (fx.easing === undefined ||
      (typeof fx.easing === "string" && Object.hasOwn(easing, fx.easing)))
  );
}
const legacyNames: Record<keyof typeof classic, string> = {
  fade: "fade",
  slide: "motionSlide",
  zoom: "pop",
  wipe: "motionWipe",
  rise: "motionRise",
  drop: "motionDrop",
  twirl: "twirl",
  iris: "iris",
  turn: "turn",
};
export function keyframes(key: Effect) {
  return Object.hasOwn(classic, key)
    ? legacyNames[key as keyof typeof classic]
    : "lm-" + key;
}
export function curve(fx: MotionEffect) {
  if (fx.easing) return fx.easing;
  if (fx.animation && Object.hasOwn(paths, fx.animation)) return "linear";
  return fx.animation === "slide" || fx.animation === "fade"
    ? "ease"
    : "ease-out";
}
