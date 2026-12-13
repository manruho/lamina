import { useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Sigma, X } from "lucide-react";
import {
  equationItem,
  snippets,
  MacroContext,
  standaloneTex,
  typeset,
} from "./Formula";
import { placeInSpace } from "./geometry";
import type { Item } from "./model";
import { style, Visual } from "./Visual";

const commands = (
  "frac dfrac sqrt sum prod int iint oint lim infty partial nabla cdot times div pm mp " +
  "alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi varphi chi psi omega " +
  "Gamma Delta Theta Lambda Xi Pi Sigma Upsilon Phi Psi Omega " +
  "approx sim simeq equiv neq leq geq propto to rightarrow leftarrow Rightarrow Leftrightarrow mapsto " +
  "forall exists in notin subset subseteq cap cup emptyset " +
  "sin cos tan log ln exp min max arg det operatorname mathbb mathcal mathbf mathrm boldsymbol text " +
  "left right big quad qquad begin end vec bar hat tilde dot ddot overline underbrace overset " +
  "bra ket braket norm abs vect ce pu stepA stepB stepC stepD stepE"
).split(" ");

export function TexEntry({
  target,
  initial,
  paper,
  width,
  items,
  color,
  close,
  save,
}: {
  target?: Item;
  initial: string;
  paper: HTMLElement;
  width: number;
  items: Item[];
  color: string;
  close: () => void;
  save: (draft: Item) => void;
}) {
  const macros = useContext(MacroContext);
  const input = useRef<HTMLTextAreaElement>(null);
  const [source, setSource] = useState(initial);
  const [draft, preview] = useState<Item>();
  const [index, choose] = useState(0);
  const [prefix, suggest] = useState("");
  const [top, dockTop] = useState(false);
  const names = useMemo(() => {
    const defined = Array.from(
      macros.matchAll(
        /\\(?:newcommand|renewcommand|providecommand|def)\s*\{?\\([a-zA-Z]+)/g,
      ),
      (m) => m[1],
    );
    return [...new Set([...defined, ...commands])];
  }, [macros]);
  const matches = prefix
    ? names
        .filter((name) => name.startsWith(prefix) && name !== prefix)
        .slice(0, 5)
    : [];
  const value = standaloneTex(source) ?? source.trim();
  const error = useMemo(() => {
    try {
      if (value) typeset(value, true, true, macros);
      return "";
    } catch (err) {
      return (err as Error).message.replace(/^KaTeX parse error: /, "");
    }
  }, [value, macros]);

  useLayoutEffect(() => {
    const field = input.current!;
    field.setSelectionRange(initial.length, initial.length);
  }, [initial]);

  useLayoutEffect(() => {
    if (!value || error) {
      preview(undefined);
      return;
    }
    const measured = equationItem(value, width, macros, color, target?.size);
    let next: Item;
    if (target) {
      const w = Math.max(measured.w, target.w);
      const h = Math.max(measured.h, target.h);
      next = {
        ...target,
        value,
        w,
        h,
        size: measured.size,
        x:
          w === target.w
            ? target.x
            : Math.max(0, Math.min(width - w, target.x - (w - target.w) / 2)),
        y:
          h === target.h
            ? target.y
            : Math.max(0, Math.min(720 - h, target.y - (h - target.h) / 2)),
      };
    } else {
      next = placeInSpace([measured], items, width)[0];
    }
    preview(next);
    const rect = paper.getBoundingClientRect();
    dockTop(
      rect.top + ((next.y + next.h / 2) * rect.height) / 720 >
        innerHeight * 0.6,
    );
  }, [value, error, target, width, items, macros, color, paper]);

  function complete(field: HTMLTextAreaElement) {
    const { selectionStart: start, selectionEnd: end, value } = field;
    const word =
      start === end && !/[A-Za-z]/.test(value[start] ?? "")
        ? value.slice(0, start).match(/(?<!\\)\\([A-Za-z]+)$/)?.[1]
        : "";
    suggest(word ?? "");
    choose(0);
  }
  function insert(code: string, replace = 0) {
    const field = input.current!;
    const start = field.selectionStart - replace;
    const [before, sample, after] = code.split("§");
    const argument = sample
      ? source.slice(start, field.selectionEnd) || sample
      : "";
    field.focus();
    field.setRangeText(
      before + argument + (after ?? ""),
      start,
      field.selectionEnd,
      "end",
    );
    const pos = start + before.length;
    field.setSelectionRange(pos, pos + argument.length);
    setSource(field.value);
    suggest("");
  }

  return (
    <div className={"overlay texOverlay" + (top ? " dockTop" : "")}>
      {draft &&
        createPortal(
          <div className="element texDraft" style={style(draft)}>
            <Visual e={draft} />
          </div>,
          paper,
        )}
      <section role="dialog" aria-label="TeX 直接入力" className="texDock">
        <header>
          <Sigma size={18} />
          <strong>TeX</strong>
          {snippets.map(([label, code]) => (
            <button
              key={label}
              onMouseDown={(ev) => ev.preventDefault()}
              onClick={() => insert(code)}
            >
              {label}
            </button>
          ))}
          <button
            aria-label="キャンセル"
            title="キャンセル (Esc)"
            onClick={close}
          >
            <X size={16} />
          </button>
        </header>
        <textarea
          aria-label="TeX ソース"
          autoFocus
          spellCheck={false}
          placeholder="E = mc^2"
          rows={4}
          ref={input}
          value={source}
          onChange={(ev) => {
            setSource(ev.target.value);
            complete(ev.target);
          }}
          onSelect={(ev) => complete(ev.currentTarget)}
          onKeyDown={(ev) => {
            if (ev.nativeEvent.isComposing) return;
            if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) {
              ev.preventDefault();
              if (draft) save(draft);
            } else if (matches.length && !ev.shiftKey) {
              if (ev.key === "Tab") {
                ev.preventDefault();
                insert(matches[index] + " ", prefix.length);
              } else if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
                ev.preventDefault();
                choose(
                  (index + (ev.key === "ArrowUp" ? -1 : 1) + matches.length) %
                    matches.length,
                );
              }
            }
          }}
        />
        {matches.length > 0 && (
          <div className="texMatches">
            {matches.map((name, i) => (
              <button
                key={name}
                aria-pressed={index === i}
                onMouseDown={(ev) => ev.preventDefault()}
                onClick={() => insert(name + " ", prefix.length)}
              >
                \{name}
              </button>
            ))}
            <small>↑↓ 選択 · Tab 補完</small>
          </div>
        )}
        <footer>
          {error ? (
            <small className="texWarning" role="alert">
              {error}
            </small>
          ) : (
            <small>Enter で改行 · Ctrl / ⌘ + Enter で確定</small>
          )}
          <button
            className="primary"
            disabled={!draft}
            onClick={() => draft && save(draft)}
          >
            <Check size={16} />
            {target ? "更新" : "挿入"}
          </button>
        </footer>
      </section>
    </div>
  );
}
