import katex from "katex";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check } from "lucide-react";
import { segments } from "./runs";
import type { Item } from "./model";
import "katex/dist/katex.min.css";
import "./formula.css";

export function typeset(value: string, display = true, strict = false) {
  try {
    return {
      __html: katex.renderToString(value, {
        displayMode: display,
        output: "html",
        throwOnError: strict,
        trust: false,
        maxSize: 20,
        maxExpand: 500,
        macros: {
          "\\ket": "\\left|#1\\right\\rangle",
          "\\bra": "\\left\\langle#1\\right|",
          "\\braket": "\\left\\langle#1\\,\\middle|\\,#2\\right\\rangle",
          "\\norm": "\\left\\lVert#1\\right\\rVert",
          "\\abs": "\\left|#1\\right|",
          "\\vect": "\\boldsymbol{#1}",
        },
      }),
    };
  } catch (error) {
    if (strict) throw error;
    return { __html: '<span style="color:#be2441">⚠</span>' };
  }
}
const inlinePattern = () =>
  /(?<!\\)\$(?!\s)([^$\n]+?)(?<![\\\s])\$(?!\d)|\\\((.+?)\\\)/g;
export const containsMath = (s: string) => inlinePattern().test(s);
export function formulaError(t: Item) {
  try {
    if (t.kind === "math") typeset(t.value, true, true);
    else if (t.inlineTex !== false)
      for (const match of t.value.matchAll(inlinePattern()))
        typeset(match[1] ?? match[2], false, true);
    return false;
  } catch {
    return true;
  }
}
export function TextLayer({ t }: { t: Item }) {
  const chunks = segments(t);
  function render(a: number, b: number) {
    return chunks
      .filter((r) => r.start < b && r.end > a)
      .map((r) => (
        <span
          key={a + ":" + r.start}
          style={{
            fontSize: r.script && r.script !== "normal" ? r.size * 0.7 : r.size,
            verticalAlign:
              r.script === "super"
                ? "super"
                : r.script === "sub"
                  ? "sub"
                  : undefined,
            backgroundColor: r.highlight || undefined,
            fontStyle: r.italic ? "italic" : "normal",
            fontWeight: r.bold ? 700 : 400,
            color: r.color,
            textDecoration:
              [r.underline ? "underline" : "", r.strike ? "line-through" : ""]
                .join(" ")
                .trim() || "none",
          }}
        >
          {t.value.slice(Math.max(r.start, a), Math.min(r.end, b))}
        </span>
      ));
  }
  const pieces = [];
  let start = 0;
  for (const m of t.inlineTex === false
    ? []
    : t.value.matchAll(inlinePattern())) {
    const i = m.index;
    pieces.push(render(start, i));
    pieces.push(
      <span
        key={"eq" + i}
        className="mathInText"
        dangerouslySetInnerHTML={typeset(m[1] ?? m[2], false)}
      />,
    );
    start = i + m[0].length;
  }
  if (
    !start &&
    !t.runs &&
    !t.highlight &&
    !t.strike &&
    (!t.script || t.script === "normal")
  )
    return <>{t.value}</>;
  return (
    <>
      {pieces}
      {render(start, t.value.length)}
    </>
  );
}
const groups = [
  {
    label: "基本",
    cells: [
      ["分数", "\\frac{§a§}{b}"],
      ["平方根", "\\sqrt{§x§}"],
      ["べき乗", "{§x§}^{n}"],
      ["添字", "{§x§}_{i}"],
      ["総和", "\\sum_{i=1}^{n} §x_i§"],
      ["積分", "\\int_a^b §f(x)§\\,dx"],
      ["極限", "\\lim_{x\\to 0} §f(x)§"],
      ["偏微分", "\\frac{\\partial §f§}{\\partial x}"],
      ["ベクトル", "\\vec{§v§}"],
      ["絶対値", "\\abs{§x§}"],
      ["ノルム", "\\norm{§v§}"],
      ["行列", "\\begin{pmatrix}§a§ & b \\\\ c & d\\end{pmatrix}"],
    ],
  },
  {
    label: "記号",
    cells: [
      "alpha",
      "beta",
      "gamma",
      "delta",
      "epsilon",
      "theta",
      "lambda",
      "mu",
      "nu",
      "pi",
      "rho",
      "sigma",
      "tau",
      "phi",
      "psi",
      "omega",
      "Delta",
      "Gamma",
      "Phi",
      "Omega",
      "infty",
      "partial",
      "nabla",
      "pm",
      "leq",
      "geq",
      "neq",
      "approx",
      "times",
      "cdot",
      "rightarrow",
      "Rightarrow",
    ].map((t) => [t, "\\" + t + " "]),
  },
  {
    label: "数式",
    cells: [
      ["二次方程式", "x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}"],
      [
        "正規分布",
        "f(x)=\\frac{1}{\\sqrt{2\\pi}\\sigma}e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}",
      ],
      [
        "フーリエ変換",
        "F(\\omega)=\\int_{-\\infty}^{\\infty} f(t)e^{-i\\omega t}\\,dt",
      ],
      [
        "シュレーディンガー方程式",
        "i\\hbar\\frac{\\partial}{\\partial t}\\ket{\\psi}=\\hat{H}\\ket{\\psi}",
      ],
      ["平均", "\\bar{x}=\\frac{1}{n}\\sum_{i=1}^n x_i"],
      ["連立方程式", "\\begin{cases}x+y=1 \\\\ x-y=0\\end{cases}"],
    ],
  },
];
const palettes = groups.map((group) =>
  group.cells.map(([name, code]) => ({
    name,
    code,
    html: typeset(code.replaceAll("§", ""), false),
  })),
);
export function FormulaEditor({
  value,
  set,
}: {
  value: string;
  set: (v: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const selection = useRef<[number, number] | null>(null);
  // Commit the placeholder selection before a subsequent edit can start.
  useLayoutEffect(() => {
    if (!selection.current || !ref.current) return;
    ref.current.focus();
    ref.current.setSelectionRange(...selection.current);
    selection.current = null;
  });
  const [tab, switchTo] = useState(0);
  const error = useMemo(() => {
    try {
      typeset(value, true, true);
      return "";
    } catch (err) {
      return String((err as Error).message).replace(/^KaTeX parse error: /, "");
    }
  }, [value]);
  function insert(code: string) {
    const el = ref.current!;
    const fresh = value === "E = mc^2" && el.selectionStart === el.selectionEnd;
    const start = fresh ? 0 : el.selectionStart,
      end = fresh ? value.length : el.selectionEnd;
    const [before, sample, after] = code.split("§");
    const content = (fresh ? "" : value.slice(start, end)) || sample || "";
    const replacement = sample ? before + content + after : code;
    const cursor = start + before.length;
    selection.current = [cursor, cursor + (sample ? content.length : 0)];
    set(value.slice(0, start) + replacement + value.slice(end));
  }
  return (
    <>
      <label className="row">
        LaTeX{" "}
        {error ? (
          <AlertTriangle color="#bc5720" size={16} />
        ) : (
          <Check color="#138461" size={16} />
        )}
      </label>
      <textarea
        aria-label="LaTeX"
        spellCheck={false}
        className="texInput"
        ref={ref}
        value={value}
        onChange={(a) => set(a.target.value)}
      />
      {!!error && (
        <small role="alert" className="texWarning">
          {error}
        </small>
      )}
      <div className="mathTabs">
        {groups.map((g, i) => (
          <button
            key={i}
            onClick={() => switchTo(i)}
            className={tab === i ? "active" : ""}
          >
            {g.label}
          </button>
        ))}
      </div>
      <div className={"mathPad tab" + tab}>
        {palettes[tab].map(({ name, code, html }) => (
          <button
            title={name}
            aria-label={name}
            key={name}
            onMouseDown={(ev) => ev.preventDefault()}
            onClick={() => insert(code)}
            dangerouslySetInnerHTML={html}
          />
        ))}
      </div>
    </>
  );
}
