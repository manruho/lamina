import { Slider } from "./Slider";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { Pause, Play, RotateCcw, StepForward } from "lucide-react";
import type { Item } from "./model";
import {
  height,
  width,
  type FrameRequest,
  type FrameResult,
  type Slider as Parameter,
} from "./simulation";

export type Snapshot = { canvas: HTMLCanvasElement; values: number[] };
const initialPointer = { x: width / 2, y: height / 2, down: false, travel: 0 };

export function SimulationPlayer({
  scene,
  autoplay = true,
  startDelay = 0,
  poster,
  onFrame,
}: {
  scene: NonNullable<Item["simulation"]>;
  autoplay?: boolean;
  startDelay?: number;
  poster?: string;
  onFrame?: (snapshot?: Snapshot) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const timer = useRef<HTMLOutputElement>(null);
  const [playing, play] = useState(autoplay);
  const [speed, setSpeed] = useState(1);
  const [generation, restart] = useState(0);
  const [initialDelay] = useState(startDelay);
  const [sliders, setSliders] = useState<Parameter[]>([]);
  const [error, report] = useState("");
  const [ready, setReady] = useState(false);
  const pointer = useRef(initialPointer);
  const values = useRef(scene.values);
  const parameterVersion = useRef(0);
  const dirty = useRef(false);
  const steps = useRef(0);
  const playback = useEffectEvent(() => ({ playing, speed }));
  const notify = useEffectEvent((frame?: Snapshot) => onFrame?.(frame));

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const worker = new Worker(
      new URL("./simulation.worker.ts", import.meta.url),
      { type: "module" },
    );
    let raf = 0,
      watchdog = 0,
      last = 0,
      time = 0;
    let controls = "";
    let sentVersion = 0;
    let busy = false;
    function stop() {
      worker.terminate();
      clearTimeout(watchdog);
      cancelAnimationFrame(raf);
    }
    function fail(message: string) {
      stop();
      report(message);
      play(false);
      notify();
    }
    function send(input: FrameRequest) {
      busy = true;
      sentVersion = parameterVersion.current;
      dirty.current = false;
      watchdog = window.setTimeout(
        () => fail("実行時間を超えました"),
        input.source === undefined ? 2000 : 10000,
      );
      worker.postMessage(input);
    }
    function tick(now: number) {
      raf = requestAnimationFrame(tick);
      if (busy) return;
      const { playing, speed } = playback();
      const dt =
        playing && last
          ? Math.min(0.05, (now - last) / 1000) * speed
          : steps.current
            ? 1 / 60
            : 0;
      last = playing ? now : 0;
      if (!dt && !dirty.current) return;
      if (steps.current) steps.current--;
      time += dt;
      send({ dt, t: time, values: values.current, pointer: pointer.current });
    }
    worker.onerror = () => fail("シミュレーションを起動できませんでした");
    worker.onmessage = ({ data }: MessageEvent<FrameResult>) => {
      clearTimeout(watchdog);
      if ("error" in data) return fail(data.error);
      busy = false;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(data.image, 0, 0);
      data.image.close();
      if (timer.current) timer.current.value = time.toFixed(2) + " s";
      // A slider can move again before the previous frame arrives.
      if (sentVersion !== parameterVersion.current) return;
      const key = JSON.stringify(data.sliders);
      if (controls !== key) {
        controls = key;
        setSliders(data.sliders);
      }
      const current = data.sliders.map((s) => s.value);
      values.current = current;
      notify({ canvas: el, values: current });
      setReady(true);
    };
    const delay = window.setTimeout(
      () => {
        send({
          source: scene.source,
          dt: 0,
          t: 0,
          values: values.current,
          pointer: pointer.current,
        });
        raf = requestAnimationFrame(tick);
      },
      generation ? 0 : initialDelay * 1000,
    );
    return () => {
      clearTimeout(delay);
      stop();
    };
  }, [scene.source, generation, initialDelay]);

  function point(
    ev: PointerEvent<HTMLCanvasElement>,
    down = pointer.current.down,
  ) {
    const el = ev.currentTarget;
    const prev = pointer.current;
    const x = (ev.nativeEvent.offsetX * width) / el.clientWidth;
    const y = (ev.nativeEvent.offsetY * height) / el.clientHeight;
    const travel = prev.down
      ? prev.travel + Math.hypot(x - prev.x, y - prev.y)
      : 0;
    pointer.current = { x, y, down, travel };
    dirty.current = true;
  }
  return (
    <div
      className={"simulation" + (poster ? " simLive" : "")}
      data-paused={!playing || undefined}
      onClick={(ev) => {
        // Only a linked canvas should invoke the presenter's click handler.
        if (
          ev.target !== canvas.current ||
          pointer.current.travel > 5 ||
          !ev.currentTarget.closest("[data-link]")
        )
          ev.stopPropagation();
      }}
    >
      {poster && !ready && (
        <img src={poster} alt="" width="100%" height="100%" />
      )}
      <canvas
        ref={canvas}
        width={width}
        height={height}
        aria-label="シミュレーション"
        onPointerDown={(ev) => {
          ev.currentTarget.setPointerCapture(ev.pointerId);
          point(ev, true);
        }}
        onPointerMove={(ev) => point(ev)}
        onPointerUp={(ev) => point(ev, false)}
        onPointerCancel={(ev) => point(ev, false)}
      />
      {error && <div role="alert">{error}</div>}
      <div className="simPanel">
        <div className="simTransport">
          <button
            title={playing ? "一時停止" : "再生"}
            disabled={!ready || !!error}
            onClick={() => play(!playing)}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <button
            title="コマ送り"
            disabled={!ready || !!error}
            onClick={() => {
              play(false);
              steps.current++;
            }}
          >
            <StepForward />
          </button>
          <button
            title="最初に戻す"
            onClick={() => {
              notify();
              setReady(false);
              report("");
              steps.current = 0;
              pointer.current = initialPointer;
              restart(generation + 1);
            }}
          >
            <RotateCcw />
          </button>
          <output ref={timer}>0.00 s</output>
          <b />
          <select
            aria-label="再生速度"
            value={speed}
            onChange={(ev) => setSpeed(+ev.target.value)}
          >
            {[0.25, 0.5, 1, 2, 4].map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
        </div>
        {!!sliders.length && (
          <div className="simSliders">
            {sliders.map(({ label, min, max, step, value }, i) => (
              <label key={i}>
                <span>{label}</span>
                <span>{value}</span>
                <Slider
                  aria-label={label}
                  min={min}
                  max={max}
                  step={step}
                  value={value}
                  onChange={(ev) => {
                    const next = +ev.target.value;
                    parameterVersion.current++;
                    onFrame?.();
                    values.current = sliders.map((s, j) =>
                      i === j ? next : s.value,
                    );
                    setSliders(
                      sliders.map((s, j) =>
                        i === j ? { ...s, value: next } : s,
                      ),
                    );
                    dirty.current = true;
                  }}
                />
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
