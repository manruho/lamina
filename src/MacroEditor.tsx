import { EditorDialog } from "./EditorDialog";
import { useState } from "react";
import { Braces } from "lucide-react";
import { typeset } from "./Formula";

const sample =
  "\\newcommand{\\RR}{\\mathbb{R}}\n\\newcommand{\\inner}[2]{\\left\\langle #1,#2\\right\\rangle}";
const example = "x \\in \\mathbb{R}^n,\\quad \\langle x,y\\rangle = x^T y";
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
  const [formula, preview] = useState(example);
  let error = "";
  try {
    const html = typeset("", true, true, source).__html;
    if (html !== typeset("", true, true).__html)
      error = "定義だけを入力してください。";
  } catch (err) {
    error = (err as Error).message;
  }
  return (
    <EditorDialog
      title="共有マクロ"
      className="researchDialog"
      icon={Braces}
      close={close}
    >
      <div className="researchActions">
        <label htmlFor="macroSource">マクロ定義（LaTeX）</label>
        <b />
        <button
          className="dialogButton"
          disabled={!!source.trim()}
          onClick={() => {
            set(sample);
            if (formula === example)
              preview("x \\in \\RR^n,\\quad \\inner{x}{y} = x^T y");
          }}
        >
          定義例を挿入
        </button>
      </div>
      <textarea
        id="macroSource"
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
      <label htmlFor="macroFormula">プレビュー用の数式</label>
      <input
        id="macroFormula"
        spellCheck={false}
        aria-label="数式のプレビュー"
        value={formula}
        onChange={(ev) => preview(ev.target.value)}
      />
      <div
        className="macroPreview"
        dangerouslySetInnerHTML={typeset(formula, true, false, source)}
      />
      <div className="dialogActions">
        <small>本文と独立数式で使用できます。</small>
        <b />
        <button onClick={close}>キャンセル</button>
        <button
          className="primary"
          disabled={!!error}
          onClick={() => save(source.trim())}
        >
          全スライドに適用
        </button>
      </div>
    </EditorDialog>
  );
}
