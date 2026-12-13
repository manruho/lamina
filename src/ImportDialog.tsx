import { selectedShows } from "./masters";
import { useState } from "react";
import {
  Check,
  FilePlus,
  Import,
  ListChecks,
  TriangleAlert,
  X,
} from "lucide-react";
import { MacroContext } from "./Formula";
import { Render } from "./Visual";
import type { ImportResult } from "./pptx";
import type { Deck } from "./model";
import "./import.css";

export function ImportDialog({
  data,
  close,
  apply,
}: {
  data: ImportResult;
  close: () => void;
  apply: (d: Deck, insert: boolean) => void;
}) {
  const { deck, warnings } = data;
  const [selected, set] = useState(() => deck.slides.map(() => true));
  const slides = deck.slides.filter((_, i) => selected[i]);
  const [active, view] = useState(0);
  const current = deck.slides[active];
  const toggle = (i: number) => set(selected.map((v, j) => (i === j ? !v : v)));
  const preview = (i: number) => (
    <div
      className="importPaper"
      style={{
        aspectRatio: deck.width + "/720",
        background: deck.slides[i].bg,
      }}
    >
      <div
        className="paper"
        style={{
          width: deck.width,
          transform: "scale(calc(100cqw / " + deck.width + "px))",
        }}
      >
        <MacroContext value={deck.macros ?? ""}>
          <Render s={deck.slides[i]} />
        </MacroContext>
      </div>
    </div>
  );
  return (
    <div className="overlay">
      <section
        className="pptxDialog"
        role="dialog"
        aria-label="PowerPoint の取り込み"
      >
        <div className="importHead">
          <Import />
          <strong>{deck.title}</strong>
          <small>
            {slides.length} / {selected.length}
          </small>
          <b />
          <button title="キャンセル" onClick={close}>
            <X />
          </button>
        </div>
        <div className="importPages">
          <div className="importList">
            <button
              onClick={() =>
                set(selected.map(() => slides.length !== selected.length))
              }
            >
              <ListChecks />
              {slides.length === selected.length ? "すべて解除" : "すべて選択"}
            </button>
            {deck.slides.map((s, i) => (
              <div key={s.id} className={i === active ? "currentImport" : ""}>
                <button
                  className="include"
                  aria-label={i + 1 + " 枚目を選択"}
                  aria-pressed={selected[i]}
                  onClick={() => toggle(i)}
                >
                  {selected[i] && <Check />}
                </button>
                <button
                  className="importThumb"
                  onClick={() => view(i)}
                  aria-label={i + 1 + " 枚目を確認"}
                >
                  {preview(i)}
                  <small>
                    {i + 1}
                    {warnings[i].length > 0 && <TriangleAlert />}
                  </small>
                </button>
              </div>
            ))}
          </div>
          <div className="importCanvas">
            {preview(active)}
            <div className="importMeta">
              <span>
                {active + 1} / {deck.slides.length}
              </span>
              {warnings[active].length > 0 && (
                <span>
                  <TriangleAlert />
                  変換時に変更・省略　{warnings[active].join("、")}
                </span>
              )}
            </div>
            {current.notes && (
              <div className="importNotes">{current.notes}</div>
            )}
          </div>
        </div>
        <div className="importActions">
          <button
            disabled={!slides.length}
            onClick={() =>
              apply(
                { ...deck, slides, shows: selectedShows(deck, slides) },
                true,
              )
            }
          >
            <Import />
            選択したページを挿入
          </button>
          <button
            className="primary"
            disabled={!slides.length}
            onClick={() =>
              apply(
                { ...deck, slides, shows: selectedShows(deck, slides) },
                false,
              )
            }
          >
            <FilePlus />
            新しい資料で開く
          </button>
        </div>
      </section>
    </div>
  );
}
