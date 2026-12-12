import { type Item, type Slide } from "./model";
import { Visual, style } from "./Visual";
export const effects = {
  fade: "フェード",
  slide: "スライド",
  zoom: "ズーム",
  wipe: "ワイプ",
  rise: "浮き上がる",
  drop: "落下",
};
export function timing(s: Slide) {
  const list = s.items
    .filter((t) => t.animation && !t.hidden)
    .sort((a, b) => (a.cue ?? Infinity) - (b.cue ?? Infinity));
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
  return {
    cues,
    steps: click,
    length: latest,
    byId: new Map(cues.map((c) => [c.t.id, c])),
  };
}
export function Motion({
  s,
  step,
  still = false,
}: {
  s: Slide;
  step?: number;
  still?: boolean;
}) {
  const { byId } = timing(s);
  return s.items
    .filter((t) => !t.hidden)
    .map((t) => {
      const c = byId.get(t.id);
      const future = c && step !== undefined && c.click > step;
      const past =
        c && step !== undefined && (c.click < step || (still && !future));
      if (c && (t.exit ? past : future)) return null;
      const play = c && !future && !past;
      return (
        <div
          key={t.id}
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
          <Visual e={t} />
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
  const order = edited
    .filter((t) => t.animation)
    .sort((a, b) => (a.cue ?? Infinity) - (b.cue ?? Infinity))
    .map((t) => t.id);
  return sequence(edited, order);
}
