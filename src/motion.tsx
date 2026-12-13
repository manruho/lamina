import { derivationRows } from "./Derivation";
import { actions, jumpAction } from "./navigation";
import { type Item, type Slide } from "./model";
import { Visual, style } from "./Visual";
import { StageContext, lastMark } from "./Formula";
export const effects = {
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
export function ordered(items: Item[]) {
  return items
    .filter((t) => t.animation)
    .sort((a, b) => (a.cue ?? Infinity) - (b.cue ?? Infinity));
}
export function timing(s: Slide) {
  const list = ordered(s.items).filter((t) => !t.hidden);
  let click = 0,
    start = 0,
    end = 0,
    base = 0,
    latest = 0;
  const cues = list.map((t, index) => {
    if (!t.trigger || t.trigger === "click") {
      click++;
      base = latest + 0.35;
      start = 0;
    } else if (t.trigger === "after") start = end;
    start += t.delay ?? 0;
    const duration = t.duration ?? 0.45;
    end = start + duration;
    latest = Math.max(latest, base + end);
    return { t, index, click, start, duration, preview: base + start };
  });
  const byId = new Map(cues.map((c) => [c.t.id, c]));
  return {
    cues,
    steps: s.items.reduce(
      (max, t) =>
        t.kind === "math" && !t.hidden && !t.exit
          ? Math.max(
              max,
              t.derivation
                ? (byId.get(t.id)?.click ?? 0) +
                    derivationRows(t.value).length -
                    1
                : lastMark(t.value),
            )
          : max,
      click,
    ),
    length: latest,
    byId,
  };
}
export function Motion({
  s,
  step,
  still = false,
  live = false,
}: {
  s: Slide;
  step?: number;
  still?: boolean;
  live?: boolean;
}) {
  const { byId } = timing(s);
  return s.items
    .filter((t) => !t.hidden)
    .map((t) => {
      const c = byId.get(t.id);
      const action = jumpAction(t.link);
      const future = c && step !== undefined && c.click > step;
      const past =
        c && step !== undefined && (c.click < step || (still && !future));
      if (c && (t.exit ? past : future)) return null;
      const play = c && !future && !past;
      return (
        <div
          key={t.id + (t.exit && play ? ":exit" : "")}
          onAnimationEnd={(ev) => {
            if (t.exit && ev.target === ev.currentTarget)
              ev.currentTarget.style.pointerEvents = "none";
          }}
          data-link={t.link}
          title={
            action
              ? actions[action]
              : t.link?.startsWith("#")
                ? "スライドへ移動"
                : t.link
          }
          className={
            "element " + (play ? t.animation + (t.exit ? " leaving" : "") : "")
          }
          style={{
            ...style(t),
            ...(play
              ? {
                  animationDelay:
                    (step === undefined ? c.preview : c.start) + "s",
                  animationDuration: c.duration + "s",
                  animationDirection: t.exit ? "reverse" : "normal",
                  animationFillMode: "both",
                }
              : {}),
          }}
        >
          <StageContext
            value={
              t.derivation && step !== undefined
                ? Math.max(0, step - (c?.click ?? 0))
                : step
            }
          >
            <Visual
              e={t}
              live={live}
              startDelay={play && !t.exit ? c.start : 0}
            />
          </StageContext>
        </div>
      );
    });
}
export function sequence(items: Item[], ids: string[]) {
  const ranks = new Map(ids.map((id, i) => [id, i]));
  return items.map((t) =>
    ranks.has(t.id) ? { ...t, cue: ranks.get(t.id) } : t,
  );
}
export function setEffect(
  items: Item[],
  ids: string[],
  animation: Item["animation"],
) {
  const targets = new Set(ids);
  const edited = items.map((t) => {
    if (!targets.has(t.id)) return t;
    return animation
      ? { ...t, animation }
      : {
          ...t,
          animation: undefined,
          cue: undefined,
          delay: undefined,
          duration: undefined,
          trigger: undefined,
          exit: undefined,
        };
  });
  const order = ordered(edited).map((t) => t.id);
  return sequence(edited, order);
}

// Only commit timing properties, retaining insertions completed while the dialog was open.
export function applyMotion(live: Item[], draft: Item[]) {
  const edits = new Map(draft.map((t) => [t.id, t]));
  return live.map((t) => {
    const edited = edits.get(t.id);
    if (!edited || edited === t) return t;
    const { animation, cue, trigger, duration, delay, exit } = edited;
    return { ...t, animation, cue, trigger, duration, delay, exit };
  });
}
export function appendMotion(before: Item[], added: Item[]) {
  const items = [...before, ...added];
  if (!added.some((t) => t.animation)) return items;
  return sequence(
    items,
    [...ordered(before), ...ordered(added)].map((t) => t.id),
  );
}
