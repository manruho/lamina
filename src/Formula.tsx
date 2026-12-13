import katex from "katex";
import "katex/contrib/mhchem";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertTriangle, Check } from "lucide-react";
import { segments } from "./runs";
import { item, type Item } from "./model";
import "katex/dist/katex.min.css";
import "./formula.css";

export const MacroContext = createContext("");
export const StageContext = createContext<number | undefined>(undefined);
const marks = ["\\stepA", "\\stepB", "\\stepC", "\\stepD", "\\stepE"];
export function lastMark(value: string) {
  return marks.reduce(
    (last, mark, i) => (value.includes(mark + "{") ? i + 1 : last),
    0,
  );
}
export function typeset(
  value: string,
  display = true,
  strict = false,
  preamble = "",
  step?: number,
) {
  try {
    return {
      __html: katex.renderToString(preamble ? preamble + "\n" + value : value, {
        displayMode: display,
        output: "html",
        throwOnError: strict,
        trust: false,
        maxSize: 20,
        maxExpand: 500,
        macros: {
          ...Object.fromEntries(
            marks.map((name, i) => [
              name,
              step === undefined || step === i + 1
                ? "\\textcolor{royalblue}{#1}"
                : "{#1}",
            ]),
          ),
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
const displayPattern = /\$\$((?:[^$\\]|\\[\s\S])+)\$\$|\\\[([\s\S]+?)\\\]/;
const inline = /(?<!\\)\$(?!\s)([^$\n]+?)(?<![\\\s])\$(?!\d)|\\\(([\s\S]+?)\\\)/;
const environment =
  /\\begin\{((?:align|equation|gather)\*?|aligned|gathered|split|cases|[pbBvV]?matrix)\}[\s\S]*?\\end\{\1\}/;
export const inlinePattern = () =>
  new RegExp(
    "(?<!\\\\)(?:" + displayPattern.source + ")|" + inline.source,
    "g",
  );

export function* displayBlocks(section: string) {
  // Match the closing delimiter first, then check line boundaries. A trailing
  // sentence after the delimiter must not swallow the next display equation.
  const atLineStart = (pattern: RegExp) =>
    new RegExp("^[ \\t]*(?:" + pattern.source + ")", "gm");
  const matches = [
    ...section.matchAll(atLineStart(displayPattern)),
    ...section.matchAll(atLineStart(environment)),
  ];
  let start = 0;
  for (const match of matches.sort((a, b) => a.index - b.index)) {
    if (match.index < start) continue;
    const end = match.index + match[0].length;
    const newline = section.indexOf("\n", end);
    if (section.slice(end, newline < 0 ? undefined : newline).trim()) continue;
    if (start < match.index)
      yield* section.slice(start, match.index - 1).split("\n");
    yield match[0];
    start = newline < 0 ? section.length : newline + 1;
  }
  if (start < section.length) yield* section.slice(start).split("\n");
}

function delimited(match: RegExpMatchArray) {
  return {
    body: match[1] ?? match[2] ?? match[3] ?? match[4],
    display: !!(match[1] || match[2]),
  };
}

// A full match is required so pasting prose with one or more formulas stays text.
export function standaloneTex(source: string) {
  const value = source.trim();
  const match = inlinePattern().exec(value);
  if (match?.[0] === value) return delimited(match).body.trim();
  if (environment.exec(value)?.[0] === value) return value;
}

export const containsMath = (s: string) => inlinePattern().test(s);
export function formulaError(t: Item, preamble = "") {
  try {
    if (t.kind === "math") typeset(t.value, true, true, preamble);
    else if (t.inlineTex !== false)
      for (const match of t.value.matchAll(inlinePattern())) {
        const { body, display } = delimited(match);
        typeset(body, display, true, preamble);
      }
    return false;
  } catch {
    return true;
  }
}
// Use the same KaTeX layout as the canvas for tall matrices and long derivations.
export function equationItem(
  value: string,
  width: number,
  macros = "",
  color?: string,
  size = 40,
) {
  const probe = document.createElement("div");
  probe.className = "equation";
  probe.style.cssText =
    "position:fixed;visibility:hidden;width:max-content;height:auto";
  probe.style.fontSize = size + "px";
  probe.innerHTML = typeset(value, true, false, macros).__html;
  document.body.append(probe);
  const scale = Math.min(
    1,
    (width - 184) / probe.offsetWidth,
    560 / probe.offsetHeight,
  );
  const w = Math.min(
    width - 152,
    Math.max(180, Math.ceil(probe.offsetWidth * scale) + 32),
  );
  const h = Math.max(80, Math.ceil(probe.offsetHeight * scale) + 26);
  probe.remove();
  return item(
    "math",
    (width - w) / 2,
    (720 - h) / 2,
    w,
    h,
    value,
    Math.max(1, Math.floor(size * scale)),
    color,
  );
}
export function TextLayer({ t }: { t: Item }) {
  const chunks = segments(t);
  const preamble = useContext(MacroContext);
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
    const { body, display } = delimited(m);
    pieces.push(render(start, i));
    pieces.push(
      <span
        key={"eq" + i}
        className={display ? "mathInText mathBlock" : "mathInText"}
        dangerouslySetInnerHTML={typeset(body, display, false, preamble)}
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
export const snippets = [
  ["分数", "\\frac{§a§}{b}"],
  ["平方根", "\\sqrt{§x§}"],
  ["行列", "\\begin{pmatrix}§a§ & b \\\\ c & d\\end{pmatrix}"],
  [
    "式変形",
    "\\begin{aligned}\n§f(x)§ &= x^2+2x+1 \\\\\n&= (x+1)^2\n\\end{aligned}",
  ],
  ["場合分け", "\\begin{cases}§x§ & x\\ge 0 \\\\ -x & x<0\\end{cases}"],
  ["化学式", "\\ce{§H2O§}"],
];
const [fraction, root, matrix] = snippets;
const groups = [
  {
    label: "基本",
    cells: [
      fraction,
      root,
      ["べき乗", "{§x§}^{n}"],
      ["添字", "{§x§}_{i}"],
      ["総和", "\\sum_{i=1}^{n} §x_i§"],
      ["積分", "\\int_a^b §f(x)§\\,dx"],
      ["極限", "\\lim_{x\\to 0} §f(x)§"],
      ["偏微分", "\\frac{\\partial §f§}{\\partial x}"],
      ["ベクトル", "\\vec{§v§}"],
      ["絶対値", "\\abs{§x§}"],
      ["ノルム", "\\norm{§v§}"],
      matrix,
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
      ["化学反応式", "\\ce{2H2 + O2 -> 2H2O}"],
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
  const preamble = useContext(MacroContext);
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
      typeset(value, true, true, preamble);
      return "";
    } catch (err) {
      return String((err as Error).message).replace(/^KaTeX parse error: /, "");
    }
  }, [value, preamble]);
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
      <div
        className="stepMarks"
        title="式の一部を選択して、発表時に強調するクリック番号を指定"
      >
        段階強調
        {marks.map((name, i) => (
          <button
            key={name}
            className={value.includes(name + "{") ? "active" : ""}
            title={"ステップ " + (i + 1) + " で強調"}
            onMouseDown={(ev) => ev.preventDefault()}
            onClick={() => insert(name + "{§x§}")}
          >
            {i + 1}
          </button>
        ))}
      </div>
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
