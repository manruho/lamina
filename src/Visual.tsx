import katex from "katex";
import { memo } from "react";
import { type Item, type Slide } from "./model";
import "katex/dist/katex.min.css";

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
export const Visual = memo(function Visual({ e }: { e: Item }) {
  const { value: v, kind: k, color: c } = e;
  if (k === "math")
    return (
      <div
        className="equation"
        dangerouslySetInnerHTML={{
          __html: katex.renderToString(v, {
            throwOnError: false,
            displayMode: true,
            output: "html",
            maxSize: 20,
          }),
        }}
      />
    );
  if (k === "wave" || k === "image")
    return (
      <img
        draggable={false}
        width="100%"
        height="100%"
        src={k === "wave" ? art : v}
      />
    );
  if (k === "text") return <>{v}</>;
  if (k === "arrow" || k === "line")
    return (
      <div
        style={{
          background: c,
          height: 4,
          position: "absolute",
          top: "50%",
          width: "100%",
        }}
      >
        {k === "arrow" && (
          <span
            style={{
              position: "absolute",
              right: -1,
              top: -9,
              borderLeft: "22px solid",
              borderBlock: "11px solid transparent",
            }}
          />
        )}
      </div>
    );
  if (k === "chart")
    return (
      <svg viewBox="0 0 600 380" width="100%" height="100%">
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            stroke="#e3e7ef"
            d={"M15 " + (30 + i * 40) + "h570 M" + (20 + i * 70) + " 15v350"}
          />
        ))}
        <path d="M15 190h570M20 15v350" stroke="#8292ac" strokeWidth="2" />
        {[c, "#14bcb6", "#8999fe"].map((s, i) => (
          <polyline
            key={s + i}
            fill="none"
            stroke={s}
            strokeWidth={i ? 3 : 5}
            points={Array.from({ length: 561 }, (_, x) =>
              [
                x + 20,
                190 - (i ? 76 : 133) * Math.sin(x / 44 + (i - 1) * 0.5),
              ].join(","),
            ).join(" ")}
          />
        ))}
      </svg>
    );
  if (k === "table")
    return (
      <table>
        {v.split("\n").map((row, i) => (
          <tbody key={i}>
            <tr>
              {row.split(",").map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          </tbody>
        ))}
      </table>
    );
  return (
    <div
      style={{
        background: c,
        width: "100%",
        height: "100%",
        borderRadius: k === "ellipse" ? "50%" : 0,
      }}
    />
  );
});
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
    fontFamily: e.font,
  };
}
export function Render({ s }: { s: Slide }) {
  return s.items.map((e) => (
    <div className="element" key={e.id} style={style(e)}>
      <Visual e={e} />
    </div>
  ));
}
