import { useContext, useLayoutEffect, useRef, useState } from "react";
import { MacroContext, typeset, equationItem, standaloneTex } from "./Formula";
import { Dialog } from "./DeckTools";
import type { Item } from "./model";

// Only split outer alignment rows. Matrices and grouped expressions may contain their own & and \\.
export function derivationRows(source: string) {
  const body = (standaloneTex(source) ?? source.trim()).replace(
    /^\\begin\{(aligned|align\*?)\}([\s\S]*)\\end\{\1\}$/,
    "$2",
  );
  const rows: string[] = [];
  let depth = 0,
    row = "";
  for (const match of body.matchAll(
    /\\(?:begin|end)\{[^}]*\}|\\\\(?:\[[^\]]*\])?|\\[\s\S]|[\s\S]/g,
  )) {
    const token = match[0];
    if (!depth && token.startsWith("\\\\")) {
      if (row.trim()) rows.push(row.trim());
      row = "";
      continue;
    }
    if (token === "{" || token.startsWith("\\begin{")) depth++;
    if (token === "}" || token.startsWith("\\end{")) depth--;
    if (depth || token !== "&") row += token;
  }
  if (row.trim()) rows.push(row.trim());
  return rows;
}

export const rowRevealMs = 700;
export function FormulaStep({ row, note }: { row: string; note?: string }) {
  const macros = useContext(MacroContext);
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef<{ node: HTMLElement; x: number; y: number }[]>([]);
  useLayoutEffect(() => {
    const box = ref.current!;
    const rect = box.getBoundingClientRect();
    if (!rect.width || !box.offsetWidth) return;
    const scale = rect.width / box.offsetWidth;
    const old = previous.current.slice();
    const animate =
      old.length > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes = Array.from(
      box.querySelectorAll<HTMLElement>(".katex-html span:not(:has(span))"),
    ).filter((node) => node.textContent?.trim());
    const positions = nodes.map((node) => {
      const b = node.getBoundingClientRect();
      return {
        node,
        x: (b.left - rect.left) / scale,
        y: (b.top - rect.top) / scale,
      };
    });
    for (const { node, x, y } of positions) {
      node.style.display = "inline-block";
      if (!animate) continue;
      const index = old.findIndex(
        (v) => v.node.textContent === node.textContent,
      );
      if (index < 0)
        node.animate(
          [
            { opacity: 0, color: "#3988ff" },
            { opacity: 1, color: "#3988ff", offset: 0.6 },
            { opacity: 1 },
          ],
          rowRevealMs,
        );
      else {
        const [from] = old.splice(index, 1);
        node.animate(
          [
            {
              transform:
                "translate(" + (from.x - x) + "px," + (from.y - y) + "px)",
            },
            { transform: "none" },
          ],
          { duration: 450, easing: "ease-in-out" },
        );
      }
    }
    const ghosts = animate
      ? old.map(({ node, x, y }) => {
          const ghost = node.cloneNode(true) as HTMLElement;
          Object.assign(ghost.style, {
            position: "absolute",
            left: x + "px",
            top: y + "px",
            pointerEvents: "none",
          });
          ghost.setAttribute("aria-hidden", "true");
          box.append(ghost);
          const fade = ghost.animate([{ opacity: 0.8 }, { opacity: 0 }], {
            duration: 240,
            fill: "forwards",
          });
          fade.onfinish = () => ghost.remove();
          return ghost;
        })
      : [];
    previous.current = positions;
    return () => ghosts.forEach((v) => v.remove());
  }, [row, macros]);
  return (
    <div className="formulaStep" ref={ref}>
      <div
        key={row}
        dangerouslySetInnerHTML={typeset(row, true, false, macros)}
      />
      {note && <div className="formulaNote">{note}</div>}
    </div>
  );
}

const example = String.raw`\begin{aligned}
2x + 4 &= 10 \\
2x &= 6 \\
x &= 3
\end{aligned}`;
const exampleNotes = ["", "両辺から 4 を引く", "両辺を 2 で割る"];
function alignNotes(
  rows: string[],
  notes: (string | undefined)[],
  next: string[],
) {
  // Match unchanged expressions first, consuming repeated rows in order.
  const used = new Set<number>();
  const matches = next.map((line) => {
    const index = rows.findIndex((prev, i) => !used.has(i) && prev === line);
    if (index >= 0) used.add(index);
    return index;
  });
  return matches.map((index, i) => {
    if (index >= 0) return notes[index];
    // Keep the note when editing the expression itself in place.
    if (!used.has(i) && rows.length === next.length) return notes[i];
  });
}
export function Derivation({
  target,
  width,
  save,
  close,
}: {
  target?: Item;
  width: number;
  save: (t: Item) => void;
  close: () => void;
}) {
  const macros = useContext(MacroContext);
  const [source, set] = useState(target?.value ?? example);
  const [annotated, annotate] = useState(() => ({
    rows: derivationRows(source),
    notes: [...(target?.derivation ?? [])] as (string | undefined)[],
  }));
  const [index, go] = useState(0);
  const rows = derivationRows(source);
  const current = Math.min(index, Math.max(0, rows.length - 1));
  const body = standaloneTex(source) ?? source.trim();
  const value = /^\\begin\{align(?:ed|\*)?\}/.test(body)
    ? body
    : "\\begin{aligned}" + body + "\\end{aligned}";
  let error = "";
  try {
    if (rows.length < 2)
      error = "行の間に \\\\ を入れて、2段以上の式を入力してください。";
    if (rows.length > 20) error = "式は20段以内にしてください。";
    if (!error)
      for (const line of [value, ...rows]) typeset(line, true, true, macros);
  } catch (e) {
    error = String(e);
  }
  const customNotes = error
    ? []
    : alignNotes(annotated.rows, annotated.notes, rows);
  const defaults = !target && source === example ? exampleNotes : [];
  const notes = customNotes.map((note, i) => note ?? defaults[i] ?? "");
  function submit() {
    const measured = equationItem(
      value,
      width,
      macros,
      target?.color,
      target?.size,
    );
    const w = Math.min(width - 100, Math.max(target?.w ?? 0, measured.w, 540));
    const h = Math.max(target?.h ?? 0, measured.h, 210);
    const original = target ?? measured;
    save({
      ...original,
      value,
      w,
      h,
      size: measured.size,
      x: Math.max(0, Math.min(width - w, original.x + (original.w - w) / 2)),
      y: Math.max(0, Math.min(720 - h, original.y + (original.h - h) / 2)),
      derivation: notes,
    });
  }
  return (
    <Dialog title="式変形をステップ表示" close={close}>
      <label>TeX（行の区切りは \\）</label>
      <textarea
        aria-label="式変形のTeX"
        rows={6}
        value={source}
        onChange={(ev) => {
          // Follow edits to an annotated expression, but keep the previous
          // anchors if an incomplete edit temporarily removed a noted row.
          if (
            !error &&
            customNotes.filter(Boolean).length ===
              annotated.notes.filter(Boolean).length
          ) {
            annotate({ rows, notes: customNotes });
          }
          go(0);
          set(ev.target.value);
        }}
      />
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          <div
            className="labPreview"
            style={{ fontSize: 27, width: "100%", overflow: "auto" }}
          >
            <FormulaStep row={rows[current]} note={notes[current]} />
          </div>
          <div className="labActions">
            <button disabled={!current} onClick={() => go(current - 1)}>
              前の式
            </button>
            {current + 1} / {rows.length}
            <button
              disabled={current === rows.length - 1}
              onClick={() => go(current + 1)}
            >
              次の式
            </button>
          </div>
          <label>
            この段の注釈
            <input
              maxLength={60}
              value={notes[current] ?? ""}
              onChange={(ev) => {
                const copy = [...customNotes];
                copy[current] = ev.target.value;
                annotate({ rows, notes: copy });
              }}
            />
          </label>
        </>
      )}
      <small>
        発表中はクリックで次の式へ進みます。編集・印刷では式全体を表示します。
      </small>
      <div className="dialogActions">
        {target?.derivation && (
          <button onClick={() => save({ ...target, derivation: undefined })}>
            通常の数式に戻す
          </button>
        )}
        <button className="primary" disabled={!!error} onClick={submit}>
          {target ? "式変形を適用" : "式変形を挿入"}
        </button>
      </div>
    </Dialog>
  );
}
