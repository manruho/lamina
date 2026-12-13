import { useState, useEffect, useRef, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import {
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
import { Motion, timing, effects } from "./motion";
import { clock } from "./Talks";
import { ZoomIn } from "lucide-react";
import { Render } from "./Visual";
import "./presenter.css";

export function openConsole() {
  const desk = window.open("", "_blank", "popup,width=1080,height=730");
  if (!desk) return null;
  desk.document.title = "Lamina • 発表者ツール";
  desk.document.documentElement.lang = "ja";
  document.querySelectorAll("style,link[rel=stylesheet]").forEach((tag) => {
    const copy = tag.cloneNode(true) as HTMLLinkElement;
    if (copy.tagName === "LINK") copy.href = (tag as HTMLLinkElement).href;
    desk.document.head.appendChild(copy);
  });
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
}: {
  s: Slide;
  width: number;
  step?: number;
  still?: boolean;
}) {
  return (
    <div
      className="paper"
      style={{
        width,
        background: s.bg,
        transform: "scale(calc(100cqw / " + width + "px))",
      }}
    >
      <div
        key={s.id}
        className={
          "transitionSheet " +
          (step === undefined
            ? ""
            : (Object.entries(effects).find(
                ([, v]) => v === s.transition,
              )?.[0] ?? ""))
        }
      >
        {step === undefined ? (
          <Render s={s} />
        ) : (
          <Motion s={s} step={step} still={still} />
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
}: {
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
    [tool, setTool] = useState<Tool>("pointer"),
    [overview, grid] = useState(false);
  const [supplement, onlyExtra] = useState(false);
  const [search, query] = useState("");
  const [magnify, zoom] = useState(false);
  const [origin, focus] = useState("50% 50%");
  const resume = useRef({ index: 0, step: 0 });
  const firstExtra = slides.findIndex((s) => s.appendix);
  const mainCount = firstExtra < 0 ? slides.length : firstExtra;
  function browse(extra = false) {
    query("");
    onlyExtra(extra);
    grid(true);
  }
  const [strokes, draw] = useState<Record<string, string[]>>({});
  const laser = useRef<HTMLDivElement>(null);
  const [still, freeze] = useState(false);
  const count = (i: number) => (slides[i] ? timing(slides[i]).steps : 0);
  const max = count(n);
  const lines = strokes[s.id] ?? [];
  function jump(i: number, last = false, savedStep?: number) {
    if (i < 0 || i >= slides.length) return;
    if (!s.appendix && slides[i].appendix) resume.current = { index: n, step };
    zoom(false);
    blank(false);
    grid(false);
    freeze(last);
    reveal(savedStep ?? (last ? count(i) : 0));
    move(i);
  }
  function next() {
    if (black) return blank(false);
    if (step < max) {
      freeze(false);
      reveal(step + 1);
    } else if (n + 1 !== mainCount) jump(n + 1);
  }
  function prev() {
    if (black) return blank(false);
    if (step > 0) {
      freeze(true);
      reveal(step - 1);
    } else if (n === mainCount)
      jump(resume.current.index, true, resume.current.step);
    else jump(n - 1, true);
  }
  useEffect(() => {
    function key(ev: KeyboardEvent) {
      const k = ev.key.toLowerCase();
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
        (k === " " || k === "enter") &&
        (ev.target as Element)?.closest?.("button")
      )
        return;
      if (k === "escape") magnify ? zoom(false) : stop();
      else if (
        ["arrowright", "arrowdown", "pagedown", " ", "enter"].includes(k)
      )
        next();
      else if (["arrowleft", "arrowup", "pageup"].includes(k)) prev();
      else if (k === "home") jump(0);
      else if (k === "end") jump(mainCount - 1, true);
      else if (k === "b") blank(!black);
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
    draw((prev) => {
      const paths = [...(prev[s.id] ?? [])];
      if (start) paths.push("M" + pair + " L" + pair);
      else if (paths.length) paths[paths.length - 1] += " L" + pair;
      return { ...prev, [s.id]: paths };
    });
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
        onClick={() => blank(!black)}
      >
        <MonitorOff />
      </button>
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
            if (link.startsWith("#")) {
              const to = slides.findIndex((v) => "#" + v.id === link);
              if (to >= 0) jump(to);
              else next();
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
            <Paper s={s} width={width} step={step} still={still} />
          </div>
          <svg
            className={"ink " + tool}
            viewBox={"0 0 " + width + " 720"}
            onPointerDown={(ev) => point(ev, true)}
            onPointerMove={(ev) => point(ev, false)}
          >
            {lines.map((path, i) => (
              <path
                d={path}
                key={i}
                fill="none"
                stroke="#fa3458"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="5"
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
        {black && <div className="blackout" />}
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
          <button
            title="消去 (E)"
            onClick={() => draw({ ...strokes, [s.id]: [] })}
          >
            <Eraser />
          </button>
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
            <div className="speakerNotes">{s.notes}</div>
          </div>,
          desk.document.body,
        )}
    </>
  );
}
