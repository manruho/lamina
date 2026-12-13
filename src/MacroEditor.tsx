import { useState } from "react";
import { Braces, X } from "lucide-react";
import { typeset } from "./Formula";

const sample =
  "\\newcommand{\\RR}{\\mathbb{R}}\n\\newcommand{\\inner}[2]{\\left\\langle #1,#2\\right\\rangle}";
export function MacroEditor({
  initial,
  save,
  close,
}: {
  initial: string;
  save: (source: string) => void;
  close: () => void;
}) {
  const [source, set] = useState(initial);
  const [formula, preview] = useState(
    "x \\in \\RR,\\quad \\inner{x}{y} = x^T y",
  );
  let error = "";
  try {
    const html = typeset("", true, true, source).__html;
    if (html !== typeset("", true, true).__html)
      error = "定義だけを入力してください。";
  } catch (err) {
    error = (err as Error).message;
  }
  return (
    <div className="overlay">
      <section className="researchDialog" role="dialog" aria-label="共有マクロ">
        <h3>
          <Braces />
          共有マクロ
          <b />
          <button title="閉じる" onClick={close}>
            <X />
          </button>
        </h3>
        <label>この資料の本文と独立数式で使う LaTeX 定義</label>
        <textarea
          autoFocus
          spellCheck={false}
          aria-label="マクロ定義"
          maxLength={8000}
          placeholder={sample}
          value={source}
          onChange={(ev) => set(ev.target.value)}
        />
        {error && (
          <small role="alert" className="texWarning">
            {error}
          </small>
        )}
        <input
          aria-label="数式のプレビュー"
          value={formula}
          onChange={(ev) => preview(ev.target.value)}
        />
        <div
          className="macroPreview"
          dangerouslySetInnerHTML={typeset(formula, true, false, source)}
        />
        <div className="researchActions">
          <button disabled={!!source.trim()} onClick={() => set(sample)}>
            定義例を挿入
          </button>
          <b />
          <button
            className="primary"
            disabled={!!error}
            onClick={() => save(source.trim())}
          >
            全スライドに適用
          </button>
        </div>
      </section>
    </div>
  );
}
