import { DeskTools } from "./DeskTools";
import { destination, jumpAction } from "./navigation";
import { useState, useEffect, useRef, type PointerEvent } from "react";
import { drawStroke, type Stroke } from "./Ink";
import { createPortal } from "react-dom";
import {
  Undo2,
  CornerUpLeft,
  Sun,
  Save,
  Maximize,
  MousePointer2,
  PenLine,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  MonitorOff,
  X,
  Timer,
  Dot,
  Eraser,
  Grid2X2,
} from "lucide-react";
import { type Deck, type Slide } from "./model";
import { Motion, timing } from "./motion";
import { classic, keyframes, transitionKey } from "./effects";
import { clock } from "./Talks";
import { ZoomIn } from "lucide-react";
import { Render } from "./Visual";
import "./presenter.css";

export function openConsole() {
  const desk = window.open("", "_blank", "popup,width=1080,height=730");
  if (!desk) return null;
  desk.document.title = "Lamina • 発表者ツール";
  desk.document.documentElement.lang = "ja";
  // about:blank popups can miss stylesheet requests during their initial navigation.
  for (const sheet of document.styleSheets) {
    if (sheet.href && new URL(sheet.href).origin !== location.origin) continue;
    const style = desk.document.createElement("style");
    const base = sheet.href || document.baseURI;
    style.textContent = Array.from(sheet.cssRules, (rule) => rule.cssText)
      .join("\n")
      .replace(
        /url\("([^"]+)"\)/g,
        (_, url) => 'url("' + new URL(url, base).href + '")',
      );
    desk.document.head.appendChild(style);
  }
  desk.document.body.style.margin = "0";
  return desk;
}
function Clock({ minutes, page }: { minutes?: number; page: Slide }) {
  const [entered, setEntered] = useState(0);
  const [elapsed, tick] = useState(0),
    [running, run] = useState(true);
  useEffect(() => setEntered(elapsed), [page.id]);
  useEffect(() => {
    if (!running) return;
    const start = Date.now() - elapsed;
    const timer = setInterval(() => tick(Date.now() - start), 250);
    return () => clearInterval(timer);
  }, [running]);
  return (
    <div className="clock">
      <Timer />
      {clock(elapsed / 1000)}
      {!!minutes && (
        <small>
          {elapsed > minutes * 60000 ? "超過" : "残り"}{" "}
          {clock(minutes * 60 - elapsed / 1000)}
        </small>
      )}
      {!!page.seconds && (
        <small>
          このページ {clock((elapsed - entered) / 1000)} / {clock(page.seconds)}
        </small>
      )}
      <button
        title={running ? "一時停止" : "再開"}
        onClick={() => run(!running)}
      >
        {running ? <Pause /> : <Play />}
      </button>
      <button
        title="タイマーをリセット"
        onClick={() => {
          tick(0);
          setEntered(0);
          run(false);
        }}
      >
        <RotateCcw />
      </button>
    </div>
  );
}
function Paper({
  s,
  width,
  step,
  still,
  live = false,
}: {
  live?: boolean;
  s: Slide;
  width: number;
  step?: number;
  still?: boolean;
}) {
  const effect = step === undefined ? undefined : transitionKey(s.transition);
  return (
    <div
      className="paper"
      style={{
        width,
        transform: "scale(calc(100cqw / " + width + "px))",
      }}
    >
      <div
        key={s.id}
        style={{
          background: s.bg,
          animationName:
            effect && !Object.hasOwn(classic, effect)
              ? keyframes(effect)
              : undefined,
          animationDuration: s.transitionDuration
            ? s.transitionDuration + "s"
            : undefined,
        }}
        className={"transitionSheet " + (effect ?? "")}
      >
        {step === undefined ? (
          <Render s={s} />
        ) : (
          <Motion live={live} s={s} step={step} still={still} />
        )}
      </div>
    </div>
  );
}
type Tool = "pointer" | "pen" | "laser";
export function Presenter({
  deck,
  n,
  move,
  stop,
  desk,
  rehearse,
  practice,
  saveInk,
  sourceSlides,
}: {
  sourceSlides: Slide[];
  saveInk: (lines: Record<string, Stroke[]>) => void;
  practice: boolean;
  rehearse?: (times: Map<string, number[]>) => void;
  deck: Deck;
  n: number;
  move: (i: number) => void;
  stop: () => void;
  desk: Window | null;
}) {
  const { width, slides } = deck,
    s = slides[n];
  const [step, reveal] = useState(0),
    [black, blank] = useState(false),
    [white, light] = useState(false),
    [paused, pause] = useState(false),
    [cycle, restart] = useState(0),
    [digits, number] = useState(""),
    [color, paint] = useState("#fa3458"),
    [weight, size] = useState(5),
    [tool, setTool] = useState<Tool>("pointer"),
    [overview, grid] = useState(false);
  const [strokes, draw] = useState<Record<string, Stroke[]>>({});
  const recorded = useRef(new Map<string, number[]>());
  const began = useRef<number | null>(performance.now());
  function capture(last = false) {
    if (!rehearse || began.current === null) return;
    const times =
      recorded.current.get(s.id) ??
      Array.from(
        { length: max + 1 },
        (_, i) => s.timings?.[i] || s.advanceSeconds || 0,
      );
    times[step] = Math.max(
      0.1,
      Math.min(
        3600,
        Math.round((performance.now() - began.current) / 100) / 10,
      ),
    );
    recorded.current.set(s.id, times);
    began.current = last ? null : performance.now();
  }
  function finish() {
    capture();
    rehearse?.(recorded.current);
    stop();
  }
  const [supplement, onlyExtra] = useState(false);
  const [search, query] = useState("");
  const [magnify, zoom] = useState(false);
  const [origin, focus] = useState("50% 50%");
  const previous = useRef<{ index: number; step: number } | null>(null);
  const resume = useRef({ index: 0, step: 0 });
  const firstExtra = slides.findIndex((s) => s.appendix);
  const mainCount = firstExtra < 0 ? slides.length : firstExtra;
  const endIndex = s.appendix ? slides.length : mainCount;
  function browse(extra = false) {
    query("");
    onlyExtra(extra);
    grid(true);
  }
  const laser = useRef<HTMLDivElement>(null);
  const [still, freeze] = useState(false);
  const count = (i: number) => (slides[i] ? timing(slides[i]).steps : 0);
  const max = count(n);
  const lines = strokes[s.id] ?? [];
  // Generated bibliography pages exist only for the duration of this talk.
  const sourceIds = new Set(sourceSlides.map((page) => page.id));
  const pendingInk = Object.entries(strokes).filter(
    ([, paths]) => paths.length,
  );
  const canSave = pendingInk.some(([id]) => sourceIds.has(id));
  function saveStrokes() {
    saveInk(Object.fromEntries(pendingInk.filter(([id]) => sourceIds.has(id))));
    draw(Object.fromEntries(pendingInk.filter(([id]) => !sourceIds.has(id))));
  }
  function goBack() {
    const last = previous.current;
    if (last) jump(last.index, true, last.step);
  }
  function jump(i: number, last = false, savedStep?: number) {
    if (i < 0 || i >= slides.length) return;
    if (i !== n) previous.current = { index: n, step };
    if (!s.appendix && slides[i].appendix) resume.current = { index: n, step };
    zoom(false);
    blank(false);
    number("");
    began.current = performance.now();
    grid(false);
    freeze(last);
    reveal(savedStep ?? (last ? count(i) : 0));
    move(i);
  }
  function followLink(target: number) {
    if (target < 0 || target >= slides.length) return;
    if (target === n && step === 0) return;
    if (target > n) capture();
    jump(target);
  }
  function next() {
    if (black) return blank(false);
    if (rehearse && step === max && n === endIndex - 1) return capture(true);
    capture();
    if (step < max) {
      freeze(false);
      reveal(step + 1);
    } else if (n + 1 < endIndex) jump(n + 1);
    else if (deck.loop && !s.appendix && !practice) {
      restart((c) => c + 1);
      jump(0);
    } else if (delay) pause(true);
  }
  function prev() {
    if (black) return blank(false);
    if (step > 0) {
      began.current = performance.now();
      freeze(true);
      reveal(step - 1);
    } else if (n === mainCount)
      jump(resume.current.index, true, resume.current.step);
    else jump(n - 1, true);
  }
  const delay = practice ? undefined : s.timings?.[step] || s.advanceSeconds;
  useEffect(() => {
    if (rehearse || black || paused || overview || !delay) return;
    const timer = setTimeout(next, delay * 1000);
    return () => clearTimeout(timer);
  }, [n, step, delay, black, paused, overview, cycle, deck.loop, !!rehearse]);
  useEffect(() => {
    function key(ev: KeyboardEvent) {
      const k = ev.key.toLowerCase();
      if (
        (ev.target as Element)?.closest?.(".deskTools") &&
        (k === " " || k === "enter")
      )
        return;
      if (overview) {
        if (
          k === "escape" ||
          (k === "g" && (ev.target as Element)?.tagName !== "INPUT")
        ) {
          grid(false);
          ev.preventDefault();
        }
        return;
      }
      if (
        (ev.target as Element)?.closest?.("audio,video,input,select") &&
        k !== "escape"
      )
        return;
      if (/^\d$/.test(k)) {
        number((digits + k).slice(-4));
        ev.preventDefault();
        return;
      }
      if (digits) {
        number("");
        if (k === "enter") {
          ev.preventDefault();
          jump(Number(digits) - 1);
          return;
        }
        if (k === "escape") return;
      }
      if (
        (k === " " || k === "enter") &&
        (ev.target as Element)?.closest?.("button")
      )
        return;
      if (k === "escape") magnify ? zoom(false) : stop();
      else if (
        ["arrowright", "arrowdown", "pagedown", " ", "enter"].includes(k)
      )
        next();
      else if (ev.altKey && k === "arrowleft") goBack();
      else if (["arrowleft", "arrowup", "pageup"].includes(k)) prev();
      else if (k === "home") jump(0);
      else if (k === "end") jump(mainCount - 1, true);
      else if (k === "b" || k === "w") {
        light(k === "w");
        blank(!black || white !== (k === "w"));
      } else if (k === "s" && !rehearse) pause(!paused);
      else if (k === "z" && (ev.metaKey || ev.ctrlKey))
        draw({ ...strokes, [s.id]: lines.slice(0, -1) });
      else if (k === "g") browse();
      else if (k === "z") zoom(!magnify);
      else if (k === "q" && firstExtra >= 0)
        s.appendix
          ? jump(resume.current.index, true, resume.current.step)
          : browse(true);
      else if (k === "p") setTool(tool === "pen" ? "pointer" : "pen");
      else if (k === "l") setTool(tool === "laser" ? "pointer" : "laser");
      else if (k === "e") draw({ ...strokes, [s.id]: [] });
      else return;
      ev.preventDefault();
    }
    window.addEventListener("keydown", key);
    desk?.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      desk?.removeEventListener("keydown", key);
    };
  });
  function point(ev: PointerEvent<SVGSVGElement>, start: boolean) {
    const r = ev.currentTarget.getBoundingClientRect();
    const x = ((ev.clientX - r.x) * width) / r.width,
      y = ((ev.clientY - r.y) * 720) / r.height;
    if (tool === "laser" && laser.current) {
      laser.current.style.left = (x / width) * 100 + "%";
      laser.current.style.top = (y / 720) * 100 + "%";
    }
    if (tool !== "pen" || !ev.buttons) return;
    if (start) ev.currentTarget.setPointerCapture(ev.pointerId);
    const pair = Math.round(x) + " " + Math.round(y);
    draw((prev) => ({
      ...prev,
      [s.id]: drawStroke(prev[s.id] ?? [], pair, color, weight, start),
    }));
  }
  const nav = (
    <>
      <button title="戻る" onClick={prev}>
        <ChevronLeft />
      </button>
      {s.appendix ? "補足 " + (n - mainCount + 1) : n + 1 + " / " + mainCount}
      {max > 0 && (
        <small>
          {step} / {max}
        </small>
      )}
      <button title="進む" onClick={next}>
        <ChevronRight />
      </button>
      <button
        title="暗転 (B)"
        className={black ? "active" : ""}
        onClick={() => {
          light(false);
          blank(!black || white);
        }}
      >
        <MonitorOff />
      </button>
      <button
        title="白い画面 (W)"
        onClick={() => {
          light(true);
          blank(!black || !white);
        }}
      >
        <Sun />
      </button>
      {rehearse ? (
        <button title="記録を保存して終了" onClick={finish}>
          <Save />
          記録を保存
        </button>
      ) : delay ? (
        <button
          title={paused ? "自動送りを再開 (S)" : "自動送りを一時停止 (S)"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      ) : null}
      <button title="終了" onClick={stop}>
        <X />
      </button>
    </>
  );
  return (
    <>
      <div
        className="present"
        onClick={(ev) => {
          if (magnify) return zoom(false);
          const link = (ev.target as Element).closest<HTMLElement>(
            "[data-link]",
          )?.dataset.link;
          if (tool === "pointer" && !black && link) {
            const action = jumpAction(link);
            if (action === "lastslideviewed") goBack();
            else if (action) {
              const target = destination(action, n, endIndex);
              if (target < endIndex) followLink(target);
            } else if (link.startsWith("#")) {
              const to = slides.findIndex((v) => "#" + v.id === link);
              followLink(to);
            } else if (/^https?:\/\//i.test(link))
              window.open(link, "_blank", "noopener,noreferrer");
            return;
          }
          if (tool !== "pen" || black) next();
        }}
      >
        <div
          className="screen"
          onPointerMove={(ev) => {
            if (!magnify) return;
            const rect = ev.currentTarget.getBoundingClientRect();
            focus(
              ((ev.clientX - rect.x) / rect.width) * 100 +
                "% " +
                ((ev.clientY - rect.y) / rect.height) * 100 +
                "%",
            );
          }}
          style={{
            width: "min(100vw, " + width / 7.2 + "vh)",
            aspectRatio: width + "/720",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              transform: magnify ? "scale(2)" : "none",
              transformOrigin: origin,
            }}
          >
            <Paper
              key={cycle}
              live
              s={s}
              width={width}
              step={step}
              still={still}
            />
          </div>
          <svg
            className={"ink " + tool}
            viewBox={"0 0 " + width + " 720"}
            onPointerDown={(ev) => point(ev, true)}
            onPointerMove={(ev) => point(ev, false)}
          >
            {lines.map(({ path, color, weight }, i) => (
              <path
                d={path}
                key={i}
                fill="none"
                stroke={color}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={weight}
                opacity={weight > 10 ? 0.45 : 1}
              />
            ))}
          </svg>
          {tool === "laser" && <div className="redDot" ref={laser} />}
        </div>
        {overview && (
          <div className="overview" onClick={(ev) => ev.stopPropagation()}>
            <div className="overviewSearch">
              <input
                placeholder={supplement ? "補足資料を検索" : "スライドを検索"}
                value={search}
                onChange={(ev) => query(ev.target.value)}
              />
            </div>
            {slides.map(
              (v, i) =>
                (!supplement || v.appendix) &&
                (!search ||
                  v.items.some(
                    (t) =>
                      !t.hidden &&
                      t.kind !== "image" &&
                      t.kind !== "simulation" &&
                      t.value.toLowerCase().includes(search.toLowerCase()),
                  )) && (
                  <button
                    key={v.id}
                    className={i === n ? "active" : ""}
                    onClick={() => jump(i)}
                  >
                    <div
                      className="screen"
                      style={{ aspectRatio: width + "/720" }}
                    >
                      <Paper s={v} width={width} />
                    </div>
                    {v.appendix ? "補足 " + (i - mainCount + 1) : i + 1}
                  </button>
                ),
            )}
            <button onClick={() => grid(false)}>閉じる</button>
          </div>
        )}
        {black && (
          <div
            className="blackout"
            style={{ background: white ? "white" : "black" }}
          />
        )}
        {digits && <output className="jumpNumber">{digits}</output>}
        {rehearse && (
          <div className="recordClock">
            <Clock minutes={deck.minutes} page={s} />
          </div>
        )}
        <div className="controls" onClick={(ev) => ev.stopPropagation()}>
          <button
            title="全画面"
            onClick={() =>
              document.documentElement.requestFullscreen?.().catch(() => {})
            }
          >
            <Maximize />
          </button>
          {(["pointer", "pen", "laser"] as Tool[]).map((mode, i) => (
            <button
              key={mode}
              className={mode === tool ? "active" : ""}
              title={["ポインター", "ペン (P)", "レーザー (L)"][i]}
              onClick={() => setTool(mode)}
            >
              {[<MousePointer2 />, <PenLine />, <Dot />][i]}
            </button>
          ))}
          {tool === "pen" && (
            <>
              <input
                type="color"
                title="ペンの色"
                value={color}
                onChange={(ev) => paint(ev.target.value)}
              />
              <select
                title="ペンの太さ"
                value={weight}
                onChange={(ev) => size(Number(ev.target.value))}
              >
                <option value={2}>細</option>
                <option value={5}>中</option>
                <option value={9}>太</option>
                <option value={22}>蛍光ペン</option>
              </select>
              <button
                title="ひと筆戻す"
                disabled={!lines.length}
                onClick={() => draw({ ...strokes, [s.id]: lines.slice(0, -1) })}
              >
                <Undo2 />
              </button>
            </>
          )}
          <button
            title="消去 (E)"
            onClick={() => draw({ ...strokes, [s.id]: [] })}
          >
            <Eraser />
          </button>
          {lines.length > 0 && !sourceIds.has(s.id) && (
            <small>参考文献の書き込みは発表中のみ表示</small>
          )}
          {canSave && (
            <button title="書き込みをスライドに保存" onClick={saveStrokes}>
              <Save />
            </button>
          )}
          <button
            title="拡大 (Z)"
            className={magnify ? "active" : ""}
            onClick={() => {
              setTool("pointer");
              zoom(!magnify);
            }}
          >
            <ZoomIn />
          </button>
          {firstExtra >= 0 && (
            <button
              title="補足資料 (Q)"
              onClick={() =>
                s.appendix
                  ? jump(resume.current.index, true, resume.current.step)
                  : browse(true)
              }
            >
              {s.appendix ? "本編へ" : "補足"}
            </button>
          )}
          <button
            title="直前に表示したスライド (Alt + ←)"
            onClick={goBack}
            disabled={!previous.current}
          >
            <CornerUpLeft />
          </button>
          <button
            title="一覧 (G)"
            onClick={() => (overview ? grid(false) : browse())}
          >
            <Grid2X2 />
          </button>
          <i />
          {nav}
        </div>
      </div>
      {desk &&
        !desk.closed &&
        createPortal(
          <div className="desk">
            <div className="row">
              <Clock minutes={deck.minutes} page={s} />
              <div className="row">{nav}</div>
            </div>
            <div className="deskGrid">
              <div>
                <div className="screen" style={{ aspectRatio: width + "/720" }}>
                  <Paper width={width} s={s} step={step} still={still} />
                </div>
              </div>
              <div>
                <h3>次のスライド</h3>
                {n + 1 !== mainCount && slides[n + 1] && (
                  <div
                    className="screen"
                    style={{ aspectRatio: width + "/720" }}
                  >
                    <Paper width={width} s={slides[n + 1]} />
                  </div>
                )}
              </div>
            </div>
            <DeskTools
              key={s.id}
              page={s}
              slides={slides}
              jump={jump}
              resume={() =>
                jump(resume.current.index, true, resume.current.step)
              }
            />
            <div className="speakerNotes">{s.notes}</div>
          </div>,
          desk.document.body,
        )}
    </>
  );
}
