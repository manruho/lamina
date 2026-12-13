import { useState } from "react";
import { slideHeading, type Slide, type PaperSource } from "./model";
import { Dialog } from "./DeckTools";
import { regionStyle } from "./RegionPicker";

export function Questions({
  page,
  slides,
  save,
  close,
}: {
  page: Slide;
  slides: Slide[];
  save: (questions: Slide["questions"]) => void;
  close: () => void;
}) {
  const blank: NonNullable<Slide["questions"]>[number] = {
    question: "",
    answer: "",
  };
  const [list, set] = useState(
    page.questions?.length ? page.questions : [blank],
  );
  const [index, pick] = useState(0);
  const current = list[index];
  const extra = slides.filter((s) => s.appendix && !s.skip && s.id !== page.id);
  function update(patch: Partial<typeof current>) {
    set(list.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  }
  return (
    <Dialog title="想定質問と回答メモ" close={close}>
      <p>{slideHeading(page)} · 発表者ツールで確認できます。</p>
      <div className="dialogTabs">
        {list.map((q, i) => (
          <button
            key={i}
            className={i === index ? "active" : ""}
            title={q.question}
            onClick={() => pick(i)}
          >
            Q{i + 1}
          </button>
        ))}
        <button
          onClick={() => {
            pick(list.length);
            set([...list, blank]);
          }}
        >
          質問を追加
        </button>
      </div>
      {current && (
        <div className="labControls">
          <label>
            想定質問
            <input
              autoFocus
              value={current.question}
              onChange={(ev) => update({ question: ev.target.value })}
            />
          </label>
          <label>
            回答メモ
            <textarea
              rows={5}
              value={current.answer}
              onChange={(ev) => update({ answer: ev.target.value })}
            />
          </label>
          <label>
            補足スライド
            <select
              value={current.appendix ?? ""}
              onChange={(ev) =>
                update({ appendix: ev.target.value || undefined })
              }
            >
              <option value="">指定なし</option>
              {current.appendix &&
                !extra.some((s) => s.id === current.appendix) && (
                  <option value={current.appendix}>参照できない補足</option>
                )}
              {extra.map((s) => (
                <option key={s.id} value={s.id}>
                  {slides.indexOf(s) + 1} · {slideHeading(s)}
                </option>
              ))}
            </select>
          </label>
          {!extra.length && (
            <small>「発表プラン」で補足に設定したページを指定できます。</small>
          )}
          <button
            onClick={() => {
              set(list.filter((_, i) => i !== index));
              pick(Math.max(0, index - 1));
            }}
          >
            この質問を削除
          </button>
        </div>
      )}
      <div className="dialogActions">
        <button
          className="primary"
          disabled={list.some((v) => !v.question.trim())}
          onClick={() => save(list.length ? list : undefined)}
        >
          質問を保存
        </button>
      </div>
    </Dialog>
  );
}

export function DeskTools({
  page,
  slides,
  jump,
  resume,
}: {
  page: Slide;
  slides: Slide[];
  jump: (index: number) => void;
  resume: () => void;
}) {
  const [index, pick] = useState<number>();
  const current = index === undefined ? undefined : page.questions?.[index];
  const target = slides.findIndex(
    (s) => s.appendix && s.id === current?.appendix,
  );
  const [source, open] = useState<PaperSource>();
  const [wide, zoom] = useState(false);
  const figures = page.items.filter((t) => !t.hidden && t.paperSource);
  if (!figures.length && !page.questions?.length && !page.appendix) return null;
  return (
    <div className="deskTools">
      {page.appendix && <button onClick={resume}>本編へ戻る</button>}
      {page.questions?.map((q, i) => (
        <button
          key={i}
          aria-expanded={index === i}
          onClick={() => pick(index === i ? undefined : i)}
        >
          Q{i + 1}　{q.question}
        </button>
      ))}
      {current && (
        <div className="deskAnswer">
          {current.answer}
          {current.appendix && (
            <button disabled={target < 0} onClick={() => jump(target)}>
              {target < 0
                ? "補足は発表対象外"
                : "補足を投影 · " + slideHeading(slides[target])}
            </button>
          )}
        </div>
      )}
      {figures.map((t) => (
        <button
          key={t.id}
          onClick={() => {
            zoom(false);
            open(t.paperSource);
          }}
        >
          原文 · {t.paperSource!.figure || t.paperSource!.name} p.{" "}
          {t.paperSource!.page}
        </button>
      ))}
      {source && (
        <section
          className="deskPopup"
          role="dialog"
          aria-label="論文の元ページ"
        >
          <div className="row">
            {source.name} · p. {source.page}
            <button onClick={() => zoom(!wide)}>
              {wide ? "全体表示" : "幅に合わせる"}
            </button>
            <button onClick={() => open(undefined)}>閉じる</button>
          </div>
          <div className="deskScroll">
            <div
              className="paperSnapshot"
              style={{ width: wide ? "100%" : undefined }}
            >
              <img
                src={source.snapshot}
                style={{
                  maxHeight: wide ? undefined : "78vh",
                  width: wide ? "100%" : "auto",
                  maxWidth: "100%",
                }}
                alt="論文の元ページ"
              />
              <span style={regionStyle(source.region)} />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
