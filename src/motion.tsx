import { derivationRows, rowRevealMs } from "./Derivation";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import "./effects.css";
import { actions, jumpAction } from "./navigation";
import { type Item, type Slide } from "./model";
import { Visual, style } from "./Visual";
import { StageContext, lastMark, inlinePattern, TextLayer } from "./Formula";
import {
  curve,
  enters,
  entrances,
  keyframes,
  type MotionEffect,
} from "./effects";

export function ordered(items: Item[]) {
  return items
    .filter((t) => t.animation)
    .sort((a, b) => (a.cue ?? Infinity) - (b.cue ?? Infinity));
}
export function track(t: Item): MotionEffect[] {
  return t.animation ? [t, ...(t.followUps ?? [])] : [];
}
// Keep blank lines with the next paragraph and preserve multiline TeX.
export function paragraphs(t: Item) {
  if (t.kind !== "text" || t.theorem || t.language || !t.value.includes("\n"))
    return [];
  const breaks =
    t.inlineTex === false
      ? /\r?\n/g
      : new RegExp(inlinePattern().source + "|\\r?\\n", "g");
  const ranges: { start: number; end: number }[] = [];
  let start = 0;
  for (const m of t.value.matchAll(breaks)) {
    if (!m[0].endsWith("\n") || !t.value.slice(start, m.index).trim()) continue;
    ranges.push({ start, end: m.index });
    start = m.index + m[0].length;
  }
  if (t.value.slice(start).trim()) ranges.push({ start, end: t.value.length });
  return ranges.length > 1 ? ranges : [];
}

function paragraphItem(t: Item, start: number, end: number): Item {
  const runs = t.runs
    ?.filter((r) => r.start < end && r.end > start)
    .map((r) => ({
      ...r,
      start: Math.max(0, r.start - start),
      end: Math.min(end, r.end) - start,
    }));
  return { ...t, value: t.value.slice(start, end), runs };
}

export function timing(s: Slide) {
  const list = ordered(s.items).filter((t) => !t.hidden);
  let click = 0,
    start = 0,
    end = 0,
    base = 0,
    latest = 0;
  function schedule(fx: MotionEffect) {
    if (!fx.trigger || fx.trigger === "click") {
      click++;
      base = latest + 0.35;
      start = 0;
    } else if (fx.trigger === "after") start = end;
    start += fx.delay ?? 0;
    const duration = (fx.duration ?? 0.45) * (fx.iterations ?? 1);
    end = start + duration;
    latest = Math.max(latest, base + end);
    return { click, start, duration, preview: base + start };
  }
  const cues = list.map((t, index) => {
    let derivationStart = 0;
    const parts = track(t).map((fx, i) => {
      // A standalone automatic exit is timed relative to the slide or
      // preceding object, independent of the equation's click sequence.
      const manual = (fx.trigger ?? "click") === "click";
      if (t.derivation && fx.exit && (manual || i > 0)) {
        // A chained exit follows the final row. Schedule any rows still to
        // come so an automatic exit also waits for the last reveal to finish.
        const lastRow = derivationStart + derivationRows(t.value).length - 1;
        const reveal = rowRevealMs / 1000;
        while (click < lastRow)
          schedule({ trigger: "click", duration: reveal });
        // A preceding emphasis effect can share the last row's click.
        if (click === lastRow && fx.trigger === "after")
          end = Math.max(end, reveal);
      }
      const first = schedule(fx);
      if (i === 0 && enters(fx)) derivationStart = first.click;
      const ranges =
        i === 0 && fx.byParagraph && enters(fx) ? paragraphs(t) : [];
      const lines = ranges.map((range, j) => ({
        range,
        ...(j ? schedule({ ...fx, trigger: "click" }) : first),
      }));
      const last = lines.at(-1) ?? first;
      return {
        fx,
        ...first,
        lines,
        duration: last.preview + last.duration - first.preview,
      };
    });
    return { t, index, click: parts[0].click, parts, derivationStart };
  });
  const byId = new Map(cues.map((c) => [c.t.id, c]));
  return {
    cues,
    steps: s.items.reduce(
      (max, t) =>
        t.kind === "math" && !t.hidden && !track(t).at(-1)?.exit
          ? Math.max(
              max,
              t.derivation
                ? (byId.get(t.id)?.derivationStart ?? 0) +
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
type Part = ReturnType<typeof timing>["cues"][number]["parts"][number];

function animationStyle(fx: MotionEffect, delay: number) {
  const direction = fx.exit
    ? "reverse forwards"
    : enters(fx)
      ? "normal backwards"
      : "normal none";
  return [
    keyframes(fx.animation!),
    (fx.duration ?? 0.45) + "s",
    curve(fx),
    delay + "s",
    fx.iterations ?? 1,
    direction,
  ].join(" ");
}

function AnimatedItem({
  t,
  parts,
  step,
  still,
  live,
}: {
  t: Item;
  parts: Part[];
  step?: number;
  still: boolean;
  live: boolean;
}) {
  const element = useRef<HTMLDivElement>(null);
  // Consecutive clicks may use the same CSS keyframes. Restart without
  // remounting a playing video or simulation inside the element.
  useLayoutEffect(() => {
    if (!element.current || !t.animation) return;
    element.current.style.visibility = "";
    for (const animation of element.current.getAnimations()) {
      if (animation instanceof CSSAnimation) animation.currentTime = 0;
    }
  }, [step, still, t.animation]);
  const first = parts[0];
  const last = parts.at(-1);
  if (step !== undefined && first && last) {
    if (enters(first.fx) && step < first.click) return null;
    if (last.fx.exit && (last.click < step || (still && last.click === step)))
      return null;
  }
  const playing = parts.filter(
    (p) =>
      !p.lines.length && (step === undefined || (!still && p.click === step)),
  );
  const action = jumpAction(t.link);
  const leaving = playing.find((p) => p.fx.exit);
  const animations = playing.map(({ fx, start, preview }) =>
    animationStyle(fx, step === undefined ? preview : start),
  );
  return (
    <div
      ref={element}
      data-link={t.link}
      title={
        action
          ? actions[action]
          : t.link?.startsWith("#")
            ? "スライドへ移動"
            : t.link
      }
      className={
        "element " +
        (playing.length ? "animatedItem " + playing[0].fx.animation : "") +
        (leaving ? " leaving" : "")
      }
      style={
        {
          ...style(t),
          "--travel": (t.pathDistance ?? 120) + "px",
          "--exit-at": leaving
            ? (step === undefined ? leaving.preview : leaving.start) +
              leaving.duration +
              "s"
            : undefined,
          animation: animations.join(", ") || undefined,
        } as CSSProperties
      }
      onAnimationEnd={(ev) => {
        if (
          leaving &&
          ev.target === ev.currentTarget &&
          (ev.animationName === keyframes(leaving.fx.animation!) ||
            ev.animationName === "lm-hide")
        ) {
          // The entrance and exit may share a name. Hide only after the last effect.
          if (
            ev.currentTarget
              .getAnimations()
              .every((a) => a.playState === "finished")
          ) {
            ev.currentTarget.style.visibility = "hidden";
            ev.currentTarget
              .querySelector<HTMLMediaElement>("video, audio")
              ?.pause();
          }
        }
      }}
    >
      <StageContext
        value={
          t.derivation && step !== undefined
            ? Math.max(0, step - (first && enters(first.fx) ? first.click : 0))
            : step
        }
      >
        {first?.lines.length ? (
          first.lines.map(({ range, click, start, preview }) => {
            if (step !== undefined && click > step) return null;
            const active = step === undefined || (!still && click === step);
            return (
              <div
                key={range.start}
                className="motionParagraph"
                style={{
                  animation: active
                    ? animationStyle(
                        first.fx,
                        step === undefined ? preview : start,
                      )
                    : undefined,
                }}
              >
                <TextLayer t={paragraphItem(t, range.start, range.end)} />
              </div>
            );
          })
        ) : (
          <Visual
            e={t}
            live={live}
            startDelay={
              first && enters(first.fx) && playing.includes(first)
                ? first.start
                : 0
            }
          />
        )}
      </StageContext>
    </div>
  );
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
    .map((t) => (
      <AnimatedItem
        key={t.id}
        t={t}
        parts={byId.get(t.id)?.parts ?? []}
        step={step}
        still={still}
        live={live}
      />
    ));
}

export function sequence(items: Item[], ids: string[]) {
  const ranks = new Map(ids.map((id, i) => [id, i]));
  return items.map((t) =>
    ranks.has(t.id) ? { ...t, cue: ranks.get(t.id) } : t,
  );
}

function settings({
  animation,
  trigger,
  delay,
  duration,
  exit,
  iterations,
  easing,
  byParagraph,
}: MotionEffect): MotionEffect {
  return {
    animation,
    trigger,
    delay,
    duration,
    exit,
    iterations,
    easing,
    byParagraph,
  };
}
export function replaceTrack(t: Item, next: MotionEffect[]): Item {
  const [first, ...rest] = next;
  return {
    ...t,
    ...settings(first ?? {}),
    pathDistance: first ? t.pathDistance : undefined,
    cue: first ? t.cue : undefined,
    followUps: rest.length ? rest.map(settings) : undefined,
  };
}
export function setEffect(
  items: Item[],
  ids: string[],
  animation: Item["animation"],
  exit?: boolean,
) {
  const targets = new Set(ids);
  const edited = items.map((t) => {
    if (!targets.has(t.id)) return t;
    if (!animation) return replaceTrack(t, []);
    const leaving =
      Object.hasOwn(entrances, animation) && (exit ?? t.exit ?? false);
    if (leaving && t.followUps?.length) {
      const next = track(t);
      const last = next.at(-1)!;
      if (last.exit) next[next.length - 1] = { ...last, animation };
      else next.push({ animation, exit: true, trigger: "after" });
      return replaceTrack(t, next);
    }
    return { ...t, animation, exit: leaving };
  });
  return sequence(
    edited,
    ordered(edited).map((t) => t.id),
  );
}

export function copyMotion(items: Item[], targets: string[], source: Item) {
  const edited = items.map((t) =>
    targets.includes(t.id)
      ? replaceTrack({ ...t, pathDistance: source.pathDistance }, track(source))
      : t,
  );
  return sequence(
    edited,
    ordered(edited).map((t) => t.id),
  );
}

// Only commit timing properties, retaining insertions completed while the dialog was open.
export function applyMotion(live: Item[], draft: Item[]) {
  const edits = new Map(draft.map((t) => [t.id, t]));
  return live.map((t) => {
    const edited = edits.get(t.id);
    if (!edited || edited === t) return t;
    return {
      ...replaceTrack(
        { ...t, pathDistance: edited.pathDistance },
        track(edited),
      ),
      cue: edited.cue,
    };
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
