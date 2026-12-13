import { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
import hljs from "highlight.js/lib/core";
import python from "highlight.js/lib/languages/python";
import cpp from "highlight.js/lib/languages/cpp";
import javascript from "highlight.js/lib/languages/javascript";
import rust from "highlight.js/lib/languages/rust";
import julia from "highlight.js/lib/languages/julia";
import {
  item,
  slide,
  slideHeading,
  blue,
  type Deck,
  type Slide,
  type Item,
} from "./model";
import { numberedTargets } from "./numbering";
import {
  MacroContext,
  markdownLines,
  equationItem,
  inlinePattern,
  standaloneTex,
  TextLayer,
} from "./Formula";
import { format } from "./runs";

const languages = { python, cpp, javascript, rust, julia };
for (const [name, language] of Object.entries(languages))
  hljs.registerLanguage(name, language);

export function CodeBlock({ t }: { t: Item }) {
  const language = t.language!;
  const highlights = t.highlights?.split(",").map(Number) ?? [];
  return (
    <div className="codeBlock">
      {t.value.split("\n").map((line, i) => (
        <div
          key={i}
          className={highlights.includes(i + 1) ? "highlightLine" : ""}
        >
          <span className="lineNo">{i + 1}</span>
          {Object.hasOwn(languages, language) && line.length < 4000 ? (
            <span
              dangerouslySetInnerHTML={{
                __html: hljs.highlight(line, { language }).value,
              }}
            />
          ) : (
            line
          )}
        </div>
      ))}
    </div>
  );
}

export function CodeOptions({
  t,
  modify,
}: {
  t: Item;
  modify: (a: Partial<Item>) => void;
}) {
  return (
    <>
      <select
        aria-label="言語"
        value={t.language}
        onChange={(ev) => modify({ language: ev.target.value })}
      >
        {Object.keys(languages).map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      <label>
        強調する行
        <input
          placeholder="2,4"
          value={t.highlights ?? ""}
          onChange={(ev) => modify({ highlights: ev.target.value })}
        />
      </label>
    </>
  );
}

export function label(t: Item, width: number, local = true): Item {
  const x = local ? Math.min(width - 152, Math.max(12, t.x)) : width / 2 - 70;
  const y = local
    ? t.y + t.h <= 668
      ? t.y + t.h + 6
      : Math.max(0, t.y - 44)
    : 338;
  return { ...item("text", x, y, 140, 40, "", 24, blue, true), xref: t.id };
}

export function Blocks({
  mode,
  deck,
  close,
  add,
  pages,
}: {
  mode: string;
  deck: Deck;
  close: () => void;
  add: (...items: Item[]) => void;
  pages: (slides: Slide[]) => void;
}) {
  const [kind, choose] = useState("定理");
  const [value, set] = useState("");
  const targets = numberedTargets(deck);
  const markdown = mode === "markdown";
  const theorem = {
    ...item("text", 80, 208, deck.width - 160, 190, value, 30),
    theorem: true,
    numberAs: kind,
  };
  return (
    <div className="overlay">
      <section role="dialog" className="researchDialog">
        <h3>
          {mode === "xref"
            ? "相互参照"
            : markdown
              ? "Markdown からスライドを追加"
              : "定理ブロック"}
          <b />
          <button title="閉じる" onClick={close}>
            <X />
          </button>
        </h3>
        {mode === "xref" ? (
          <div className="researchList">
            {deck.slides.map((s, i) =>
              s.skip ? null : (
                <div key={s.id} className="refRow">
                  <button
                    className="refInfo"
                    onClick={() =>
                      add({
                        ...item(
                          "text",
                          deck.width / 2 - 160,
                          330,
                          320,
                          56,
                          slideHeading(s),
                          25,
                          blue,
                        ),
                        link: "#" + s.id,
                      })
                    }
                  >
                    {i + 1}　{slideHeading(s).slice(0, 25)}
                  </button>
                  {s.items.map((t) =>
                    targets.has(t.id) ? (
                      <button
                        className="active"
                        key={t.id}
                        onClick={() => add(label(t, deck.width, false))}
                      >
                        {targets.get(t.id)!.label}
                      </button>
                    ) : null,
                  )}
                </div>
              ),
            )}
          </div>
        ) : (
          <>
            {!markdown && (
              <select
                aria-label="種類"
                value={kind}
                onChange={(ev) => choose(ev.target.value)}
              >
                {["定理", "定義", "補題", "証明"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            )}
            <textarea
              autoFocus
              aria-label="本文"
              value={value}
              onChange={(ev) => set(ev.target.value)}
              placeholder={
                markdown
                  ? "# 見出し\n- **結果** と $x^2$\n---\n# 次のスライド"
                  : "本文と $...$ のインライン数式"
              }
            />
            {markdown ? (
              <small>
                # 見出し・箇条書き・**太字**・$行内式$・$$独立数式$$ に対応。---
                の行でページを分けます。
              </small>
            ) : (
              <div className="theorem">
                <TextLayer t={theorem} />
              </div>
            )}
            <button
              className="primary"
              disabled={!value.trim()}
              onClick={() => {
                if (markdown)
                  pages(markdownSlides(value, deck.width, deck.macros));
                else {
                  const group = theorem.id;
                  add(
                    { ...theorem, group },
                    { ...label(theorem, deck.width), group, y: 158 },
                  );
                }
              }}
            >
              {markdown ? "現在のページの後に追加" : "挿入"}
            </button>
          </>
        )}
      </section>
    </div>
  );
}
// A display equation gets its own measured row. Heading and emphasis belong
// to the logical Markdown line and can continue on either side of that row.
function* markdownRows(section: string) {
  for (const tokens of markdownLines(section)) {
    const heading = /^#{1,3} /.test(tokens[0] ?? "");
    if (tokens.length)
      tokens[0] = tokens[0].replace(/^#{1,3} /, "").replace(/^[-*] /, "• ");
    // Pair markers before emitting rows. A delimiter must touch its content:
    // "*** p < 0.001" is literal, while the last star in "**value***" is a note.
    const paired = new Set<number>();
    let opening = -1;
    for (let i = 0; i < tokens.length; i++) {
      if (!/^\*{2,3}$/.test(tokens[i])) continue;
      const before = tokens[i - 1]?.at(-1) ?? " ";
      const after = tokens[i + 1]?.[0] ?? " ";
      const beforePunct = /[\p{P}\p{S}]/u.test(before);
      const afterPunct = /[\p{P}\p{S}]/u.test(after);
      const canClose =
        !/\s/.test(before) && (!beforePunct || afterPunct || /\s/.test(after));
      const canOpen =
        !/\s/.test(after) && (!afterPunct || beforePunct || /\s/.test(before));
      if (opening >= 0 && canClose) {
        paired.add(opening);
        paired.add(i);
        opening = -1;
      } else if (canOpen) {
        opening = i;
      }
    }
    let bold = false;
    let value = "";
    let spans: [number, number][] = [];
    let hasFormula = false;
    for (const [i, token] of tokens.entries()) {
      if (paired.has(i)) {
        value += token.slice(2);
        bold = !bold;
        continue;
      }
      const formula =
        /^(?:\$\$|\\\[|\\begin\{)/.test(token) && standaloneTex(token);
      if (formula) {
        if (value.trim()) yield { value, heading, spans };
        yield { formula, heading, bold };
        value = "";
        spans = [];
        hasFormula = true;
      } else {
        if (bold) spans.push([value.length, value.length + token.length]);
        value += token;
      }
    }
    if (value.trim() || !hasFormula) yield { value, heading, spans };
  }
}

// The source length cannot predict line height for matrices or aligned rows.
function measureInlineText(t: Item, macros: string) {
  const probe = document.createElement("div");
  probe.className = "element";
  Object.assign(probe.style, {
    position: "fixed",
    visibility: "hidden",
    width: t.w + "px",
    fontFamily: t.font,
    fontSize: t.size + "px",
    fontWeight: t.bold ? "700" : "400",
  });
  document.body.append(probe);
  const root = createRoot(probe);
  try {
    flushSync(() =>
      root.render(
        <MacroContext value={macros}>
          <TextLayer t={t} />
        </MacroContext>,
      ),
    );
    t.h = Math.max(t.h, probe.scrollHeight);
  } finally {
    root.unmount();
    probe.remove();
  }
}

export function markdownSlides(source: string, width: number, macros = "") {
  const pages: Slide[] = [];
  for (const section of source.split(/^---[ \t]*\r?$/m)) {
    let y = 720;
    for (const row of markdownRows(section.trim())) {
      const { heading } = row;
      if (row.formula !== undefined) {
        const equation = equationItem(
          row.formula,
          width,
          macros,
          undefined,
          heading ? 44 : 32,
        );
        equation.bold = heading || row.bold;
        if (y + equation.h > 674) {
          pages.push(slide());
          y = 62;
        }
        pages.at(-1)!.items.push({ ...equation, y });
        y += equation.h + 12;
        continue;
      }
      const { value, spans } = row;
      if (!value.trim()) {
        y += 12;
        continue;
      }
      const size = heading ? 44 : 28;
      const lineHeight = Math.ceil(size * 1.55);
      const columns = Math.floor((width - 152) / size);
      const capacity = columns * Math.floor((674 - 62) / lineHeight);
      const formulas = [...value.matchAll(inlinePattern())];
      for (let start = 0; start < value.length;) {
        let end = Math.min(start + capacity, value.length);
        if (end < value.length) {
          const space = value.lastIndexOf(" ", end - 1);
          if (space > start + capacity * 0.75) end = space + 1;
          // The preferred word break can itself be inside an inline formula.
          const math = formulas.find(
            (m) => m.index < end && m.index + m[0].length > end,
          );
          if (math)
            end = math.index > start ? math.index : math.index + math[0].length;
          else if (/[\uD800-\uDBFF]/.test(value[end - 1])) end--;
        }
        const h = Math.min(
          612,
          lineHeight * Math.ceil((end - start) / columns),
        );
        const t = item(
          "text",
          76,
          y,
          width - 152,
          h,
          value.slice(start, end),
          size,
          undefined,
          heading,
        );
        for (const [a, b] of spans) {
          if (a < end && b > start)
            t.runs = format(
              t,
              Math.max(0, a - start),
              Math.min(b, end) - start,
              { bold: true },
            );
        }
        if (formulas.some((m) => m.index >= start && m.index < end))
          measureInlineText(t, macros);
        if (y + t.h > 674) {
          pages.push(slide());
          y = 62;
        }
        t.y = y;
        pages.at(-1)!.items.push(t);
        y += t.h + (heading ? 26 : 12);
        start = end;
      }
    }
  }
  return pages;
}
