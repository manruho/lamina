import { memo, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import hljs from "highlight.js/lib/core";
import python from "highlight.js/lib/languages/python";
import cpp from "highlight.js/lib/languages/cpp";
import javascript from "highlight.js/lib/languages/javascript";
import rust from "highlight.js/lib/languages/rust";
import julia from "highlight.js/lib/languages/julia";

const languages = { python, cpp, javascript, rust, julia };
for (const [name, language] of Object.entries(languages))
  hljs.registerLanguage(name, language);

export const CodeLine = memo(function CodeLine({
  line,
  language,
}: {
  line: string;
  language?: string;
}) {
  if (!language || !Object.hasOwn(languages, language) || line.length >= 4000)
    return line;
  return (
    <span
      dangerouslySetInnerHTML={{
        __html: hljs.highlight(line, { language }).value,
      }}
    />
  );
});

export function markedLines(spec: string | undefined, count: number) {
  const marks = new Set<number>();
  for (const part of spec?.split(/[,、，]/) ?? []) {
    const range = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!range) continue;
    const first = Number(range[1]);
    if (first < 1) continue;
    const last = Math.min(count, Number(range[2] ?? first));
    for (let i = first; i <= last; i++) marks.add(i);
  }
  return marks;
}

// Keep code following block comments, including comments with nested highlighting.
function withoutComments(line: string, language?: string) {
  if (!language || !Object.hasOwn(languages, language) || line.length >= 4000)
    return line;
  const tokens = document.createElement("template");
  tokens.innerHTML = hljs.highlight(line, { language }).value;
  tokens.content
    .querySelectorAll(".hljs-comment")
    .forEach((comment) => comment.remove());
  return tokens.content.textContent ?? "";
}

// Use the browser's editing operation so indentation participates in native undo.
export function codeKey(
  ev: KeyboardEvent<HTMLTextAreaElement>,
  language?: string,
) {
  const spaces = language === "python" ? 4 : 2;
  if (ev.nativeEvent.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey)
    return;
  const field = ev.currentTarget;
  const { value, selectionStart: start, selectionEnd: end } = field;
  const from = value.slice(0, start).lastIndexOf("\n") + 1;
  const indent = " ".repeat(spaces);
  function replace(left: number, right: number, text: string) {
    ev.preventDefault();
    if (
      field.maxLength >= 0 &&
      value.length - right + left + text.length > field.maxLength
    )
      return false;
    field.setSelectionRange(left, right);
    if (!document.execCommand(text ? "insertText" : "delete", false, text)) {
      field.setRangeText(text, left, right, "end");
      field.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return true;
  }
  if (ev.key === "Enter") {
    const before = value.slice(from, start);
    const padding = before.match(/^[ \t]*/)?.[0] ?? "";
    const code = withoutComments(before, language);
    const extra =
      /[({\[]\s*$/.test(code) || (language === "python" && /:\s*$/.test(code))
        ? indent
        : "";
    if (padding || extra) replace(start, end, "\n" + padding + extra);
    return;
  }
  if (ev.key !== "Tab") return;
  if (!ev.shiftKey && start === end) {
    replace(start, end, indent);
    return;
  }
  const last = end > start && value[end - 1] === "\n" ? end - 1 : end;
  const to = value.indexOf("\n", last);
  const block = value.slice(from, to < 0 ? value.length : to);
  const prefix = new RegExp("^\\t|^ {1," + spaces + "}");
  const original = block.split("\n");
  const adjusted = original.map((line) =>
    ev.shiftKey ? line.replace(prefix, "") : indent + line,
  );
  const text = adjusted.join("\n");
  if (block === text) return; // Shift+Tab can leave an unindented line.
  const delta = adjusted[0].length - original[0].length;
  if (replace(from, from + block.length, text)) {
    const nextStart = Math.max(from, start + delta);
    // An endpoint inside removed indentation stays on its own line.
    const lastLineStart = from + text.lastIndexOf("\n") + 1;
    const nextEnd = Math.max(lastLineStart, end + text.length - block.length);
    field.setSelectionRange(nextStart, start === end ? nextStart : nextEnd);
  }
}

export function CodeEditor({
  value,
  language,
  label,
  id,
  maxLength,
  marks,
  toggle,
  change,
  run,
}: {
  value: string;
  language?: string;
  label: string;
  id?: string;
  maxLength?: number;
  marks?: Set<number>;
  toggle?: (line: number) => void;
  change: (text: string) => void;
  run?: () => void;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const lines = value.split("\n");
  function sync() {
    const field = input.current!;
    gutter.current!.style.transform = "translateY(" + -field.scrollTop + "px)";
    mirror.current!.style.transform =
      "translate(" + -field.scrollLeft + "px," + -field.scrollTop + "px)";
  }
  useLayoutEffect(sync, [value]);
  return (
    <div className="sourceEditor">
      <div
        className="sourceGutter"
        onWheel={(ev) => {
          input.current!.scrollTop += ev.deltaY;
        }}
      >
        <div ref={gutter}>
          {lines.map((_, i) =>
            toggle ? (
              <button
                type="button"
                tabIndex={-1}
                key={i}
                aria-label={i + 1 + "行目を強調"}
                aria-pressed={marks?.has(i + 1)}
                title={i + 1 + "行目の強調を切り替え"}
                onMouseDown={(ev) => ev.preventDefault()}
                onClick={() => toggle(i + 1)}
              >
                {i + 1}
              </button>
            ) : (
              <div key={i}>{i + 1}</div>
            ),
          )}
        </div>
      </div>
      <div className="sourceBody">
        <div className="sourceMirror" ref={mirror} aria-hidden="true">
          {lines.map((line, i) => (
            <div key={i} className={marks?.has(i + 1) ? "marked" : ""}>
              <CodeLine line={line} language={language} />
            </div>
          ))}
        </div>
        <textarea
          ref={input}
          id={id}
          aria-label={label}
          aria-description="Tab で字下げ、Shift + Tab で戻す、Esc で入力を終了"
          maxLength={maxLength}
          value={value}
          wrap="off"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onScroll={sync}
          onChange={(ev) => change(ev.target.value)}
          onKeyDown={(ev) => {
            if (ev.nativeEvent.isComposing) return;
            if (run && (ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
              ev.preventDefault();
              run();
            } else if (ev.key === "Escape") {
              ev.stopPropagation();
              ev.currentTarget.blur();
            } else codeKey(ev, language);
          }}
        />
      </div>
    </div>
  );
}
