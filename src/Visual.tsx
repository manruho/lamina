import { FormulaStep, derivationRows } from "./Derivation";
import { Media } from "./Media";
import { SimulationPlayer } from "./SimulationPlayer";
import { CodeBlock } from "./Blocks";
import { isNode, textColor } from "./diagram";
import { shapes } from "./shapes";
import { useContext } from "react";
import { MacroContext, StageContext, TextLayer, typeset } from "./Formula";
import { Chart, DataTable, rowsOf } from "./Data";

import { memo, type ReactNode } from "react";
import { type Item, type Slide } from "./model";

function wave() {
  let paths = "";
  for (let i = 0; i < 90; i++) {
    const t = i / 89;
    paths +=
      '<path stroke-width="1.65" opacity=".83" stroke="url(#color)" d="M420 ' +
      (490 + 260 * t) +
      " C690 " +
      (470 + 180 * t) +
      " 695 " +
      (60 + 390 * t) +
      " 918 " +
      (277 + 221 * t) +
      " S1150 " +
      (496 - 520 * t) +
      " 1400 " +
      (-60 + 280 * t) +
      '"/>';
  }
  for (let i = 0; i < 46; i++) {
    const t = i / 45;
    paths +=
      '<path stroke-width="1.3" opacity=".36" stroke="url(#color)" d="M540 740 C840 ' +
      (760 - 400 * t) +
      " 1070 " +
      (10 + 680 * t) +
      " 1380 " +
      (310 + 285 * t) +
      '"/>';
  }
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" fill="none"><defs><linearGradient id="color"><stop stop-color="#7dbbff" stop-opacity="0"/><stop offset=".36" stop-color="#578aff" stop-opacity=".42"/><stop offset=".58" stop-color="#173eff"/><stop offset=".88" stop-color="#008cfb"/><stop offset="1" stop-color="#01cbe9"/></linearGradient><pattern id="dot" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.4" fill="#9cbef4"/></pattern><linearGradient id="fade"><stop offset=".44" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white"/></linearGradient><mask id="m"><rect width="100%" height="100%" fill="url(#fade)"/></mask></defs><g mask="url(#m)"><rect x="500" width="780" height="720" fill="#eaf4ff"/><rect x="500" width="780" height="720" opacity=".8" fill="url(#dot)"/></g>' +
        paths +
        "</svg>",
    )
  );
}
const art = wave();
// Two families of phase-shifted waves on the new sample cover.
function interference() {
  const lines = [];
  for (let i = 0; i <= 96; i++) {
    const t = i / 96;
    const y = 535 + 230 * t;
    const crest = 40 + 490 * t;
    lines.push(
      `<path d="M440 ${y} C760 ${y - 25} 782 ${crest - 190} 986 ${crest + 110} S1210 ${780 - 665 * t} 1390 ${180 - 295 * t}"/>`,
    );
    lines.push(
      `<path opacity=".45" d="M605 ${845 - 135 * t} C840 ${630 - 580 * t} 1050 ${90 + 820 * t} 1360 ${530 - 260 * t}"/>`,
    );
  }
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" fill="none">
      <defs>
        <linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="565" x2="1300">
          <stop stop-color="#7796ff" stop-opacity="0"/>
          <stop offset=".35" stop-color="#4944ff" stop-opacity=".65"/>
          <stop offset=".69" stop-color="#1050fa"/>
          <stop offset="1" stop-color="#00bfdf"/>
        </linearGradient>
        <linearGradient id="mist"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#e5f5ff"/></linearGradient>
        <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.35" fill="#a9cafb"/></pattern>
      </defs>
      <path d="M530 0H1280V720H530Z" fill="url(#mist)"/>
      <path d="M760 0H1280V720H760Z" fill="url(#dots)" opacity=".58"/>
      <g transform="translate(110 0) scale(.92 1)" stroke="url(#ink)" stroke-width="1.7">${lines.join("")}</g>
    </svg>`)
  );
}
const seminarArt = interference();
export const Visual = memo(function Visual({
  e,
  children,
  live,
  startDelay,
}: {
  live?: boolean;
  startDelay?: number;
  e: Item;
  children?: ReactNode;
}) {
  if (e.kind === "simulation")
    return live && e.simulation ? (
      <SimulationPlayer
        scene={e.simulation}
        poster={e.value}
        autoplay={e.autoplay}
        startDelay={startDelay}
      />
    ) : (
      <img
        src={e.value}
        alt={e.alt ?? "シミュレーション"}
        width="100%"
        height="100%"
        draggable={false}
      />
    );
  if (e.kind === "audio" || e.kind === "video")
    return <Media e={e} live={live} startDelay={startDelay} />;
  if (!isNode(e)) return <Body e={e} />;
  return (
    <>
      <Body e={e} />
      {(children || e.value) && (
        <div
          className="nodeLabel"
          style={{
            color: textColor(e),
            justifyContent:
              e.valign === "top"
                ? "start"
                : e.valign === "bottom"
                  ? "end"
                  : "center",
          }}
        >
          {children ?? (
            <div>
              <TextLayer t={e} />
            </div>
          )}
        </div>
      )}
    </>
  );
});
function Body({ e }: { e: Item }) {
  const { value: v, kind: k, color: c } = e;
  const macros = useContext(MacroContext),
    step = useContext(StageContext);
  if (k === "math" && e.derivation && step !== undefined) {
    const rows = derivationRows(v);
    if (rows.length) {
      const i = Math.min(step, rows.length - 1);
      return <FormulaStep row={rows[i]} note={e.derivation[i]} />;
    }
  }
  if (k === "math")
    return (
      <div
        className="equation"
        dangerouslySetInnerHTML={typeset(v, true, false, macros, step)}
      />
    );
  const decoration = {
    borderRadius: e.radius,
    boxShadow: e.shadow ? "0 12px 30px #14244133" : undefined,
    border: e.stroke
      ? e.stroke + "px solid " + (e.borderColor ?? "#102142")
      : undefined,
  };
  const mask = e.mask;
  if (k === "wave" || k === "image")
    return (
      <div
        style={{
          ...decoration,
          clipPath:
            mask === "ellipse"
              ? "ellipse(50% 50%)"
              : mask
                ? "polygon(" +
                  shapes[mask][1]
                    .split(" ")
                    .map((pair) => pair.split(",").join("% ") + "%")
                    .join(",") +
                  ")"
                : undefined,
          width: "100%",
          height: "100%",
          overflow: "hidden",
          transform:
            "scale(" + (e.flipX ? -1 : 1) + "," + (e.flipY ? -1 : 1) + ")",
        }}
      >
        <img
          style={{
            display: "block",
            objectFit: e.crop,
            objectPosition: (e.panX ?? 50) + "% " + (e.panY ?? 50) + "%",
            transformOrigin: (e.panX ?? 50) + "% " + (e.panY ?? 50) + "%",
            transform: "scale(" + (e.imageZoom ?? 1) + ")",
            filter:
              e.brightness !== undefined ||
              e.contrast !== undefined ||
              e.saturation !== undefined
                ? "brightness(" +
                  (e.brightness ?? 100) +
                  "%) contrast(" +
                  (e.contrast ?? 100) +
                  "%) saturate(" +
                  (e.saturation ?? 100) +
                  "%)"
                : undefined,
          }}
          alt={e.alt ?? ""}
          draggable={false}
          width="100%"
          height="100%"
          src={k === "wave" ? (v === "interference" ? seminarArt : art) : v}
        />
      </div>
    );
  if (k === "text" && e.language) return <CodeBlock t={e} />;
  if (k === "text" && e.theorem)
    return (
      <div className="theorem">
        <TextLayer t={e} />
      </div>
    );
  if (k === "text") return <TextLayer t={e} />;
  if (k === "rect" && e.preset)
    return (
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{
          overflow: "visible",
          transform:
            "scale(" + (e.flipX ? -1 : 1) + "," + (e.flipY ? -1 : 1) + ")",
          filter: e.shadow ? "drop-shadow(0px 8px 10px #15264544)" : undefined,
        }}
      >
        <polygon
          points={shapes[e.preset][1]}
          fillOpacity={e.fillOpacity}
          fill={e.noFill ? "none" : c}
          stroke={e.borderColor ?? "#102142"}
          strokeWidth={
            ((e.stroke ?? 0) * 100) / Math.max(1, Math.min(e.w, e.h))
          }
          strokeLinejoin="round"
        />
      </svg>
    );
  if (k === "arrow" || k === "line") {
    const weight = e.stroke ?? 4,
      tip =
        k === "arrow"
          ? Math.min(Math.max(13, weight * 4), e.w / (e.both ? 2 : 1))
          : 0,
      y = e.h / 2;
    return (
      <svg
        width={e.w}
        height={e.h}
        style={{ overflow: "visible", display: "block" }}
        fill={c}
      >
        <line
          x1={e.both ? tip * 0.8 : 0}
          y1={y}
          x2={e.w - tip * 0.8}
          y2={y}
          stroke={c}
          strokeWidth={weight}
          strokeDasharray={e.dashed ? weight * 3 + " " + weight * 2 : undefined}
        />
        {tip > 0 && <path d={`M${e.w} ${y}l${-tip} ${tip / 2}v${-tip}Z`} />}
        {tip > 0 && e.both && <path d={`M0 ${y}l${tip} ${tip / 2}v${-tip}Z`} />}
      </svg>
    );
  }
  if (k === "chart") return <Chart e={e} />;
  if (k === "table") return <DataTable rows={rowsOf(v)} e={e} />;
  return (
    <div
      style={{
        background: e.noFill
          ? "transparent"
          : e.fillOpacity === undefined
            ? c
            : c +
              Math.round(e.fillOpacity * 255)
                .toString(16)
                .padStart(2, "0"),
        width: "100%",
        height: "100%",
        ...decoration,
        borderRadius: k === "ellipse" ? "50%" : e.radius,
      }}
    />
  );
}
export function style(e: Item) {
  return {
    left: e.x,
    top: e.y,
    width: e.w,
    height: e.h,
    transform: "rotate(" + e.angle + "deg)",
    color: e.color,
    fontSize: e.size,
    fontWeight: e.bold ? 700 : 400,
    textAlign: e.align,
    opacity: e.opacity,
    fontStyle: e.italic ? "italic" : "normal",
    textDecoration: !e.runs && e.underline ? "underline" : "none",
    lineHeight: e.lineHeight,
    letterSpacing: e.spacing,
    fontFamily: e.font,
  };
}
export function Render({ s }: { s: Slide }) {
  return s.items
    .filter((t) => !t.hidden)
    .map((e) => (
      <div className="element" key={e.id} style={style(e)}>
        <Visual e={e} />
      </div>
    ));
}
