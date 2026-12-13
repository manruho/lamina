import { useState } from "react";
import { Timer, X } from "lucide-react";
import { type Deck, type Slide, slideHeading } from "./model";
import { renumber, citationOrder } from "./numbering";
import { bibliography } from "./bibliography";
import { background } from "./masters";
import { palettes } from "./Gallery";

export const lengths = [5, 15, 30];
export function mainSlide(s: Slide, minutes?: number) {
  return !s.skip && !s.appendix && (!minutes || !s.exclude?.includes(minutes));
}
export function talkDeck(deck: Deck) {
  const main = deck.slides.filter((s) => mainSlide(s, deck.minutes));
  const extra = deck.slides.filter((s) => !s.skip && s.appendix);
  const filtered = renumber({ ...deck, slides: [...main, ...extra] });
  const references = bibliography(
    citationOrder(filtered),
    deck.width,
    palettes[deck.palette ?? 0],
    true,
  );
  // Continue a fully timed show through generated pages at the last slide's pace.
  if (main.length && main.every((s) => s.advanceSeconds))
    for (const page of references)
      page.advanceSeconds = main[main.length - 1].advanceSeconds;
  // Master fields refer to the source page, even in a shorter talk.
  const original = { ...deck, masters: filtered.masters };
  const indices = new Map(deck.slides.map((page, i) => [page.id, i]));
  const pages = filtered.slides.map((page) => {
    const i = indices.get(page.id)!;
    return { ...page, items: [...background(original, i), ...page.items] };
  });
  return {
    ...filtered,
    slides: [
      ...pages.slice(0, main.length),
      ...references,
      ...pages.slice(main.length),
    ],
  };
}

export function clock(seconds: number) {
  const s = Math.floor(Math.abs(seconds));
  return [Math.floor(s / 60), s % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

export function Talks({
  deck,
  close,
  save,
}: {
  deck: Deck;
  close: () => void;
  save: (deck: Deck) => void;
}) {
  const [minutes, choose] = useState(deck.minutes ?? 0);
  const [slides, set] = useState(deck.slides);
  const selected = slides.filter((s) => mainSlide(s, minutes));
  const seconds = selected.reduce((n, s) => n + (s.seconds ?? 0), 0);
  function change(page: Slide, a: Partial<Slide>) {
    set(slides.map((s) => (s === page ? { ...s, ...a } : s)));
  }
  return (
    <div className="overlay">
      <section className="researchDialog" role="dialog" aria-label="発表プラン">
        <h3>
          <Timer />
          発表プラン
          <b />
          <button title="閉じる" onClick={close}>
            <X />
          </button>
        </h3>
        <div className="researchActions">
          {[0, ...lengths].map((m) => (
            <button
              key={m}
              aria-pressed={minutes === m}
              className={minutes === m ? "active" : ""}
              onClick={() => choose(m)}
            >
              {m ? m + "分版" : "全体"}
            </button>
          ))}
          <b />
          <span className={minutes && seconds > minutes * 60 ? "error" : ""}>
            {selected.length} 枚　目標合計 {clock(seconds)}
          </span>
        </div>
        <div className="researchList planList">
          <div className="planRow">
            <strong>スライド</strong>
            {lengths.map((m) => (
              <span key={m}>{m}分</span>
            ))}
            <span>補足</span>
            <span>目標 (秒)</span>
            <span>前回</span>
          </div>
          {slides.map((s, i) => (
            <div
              key={s.id}
              className={"planRow" + (mainSlide(s, minutes) ? "" : " inactive")}
            >
              <span>
                {i + 1}　{s.skip ? "（非表示）" : ""}
                {slideHeading(s)}
              </span>
              {lengths.map((m) => (
                <input
                  key={m}
                  type="checkbox"
                  aria-label={i + 1 + "枚目 " + m + "分"}
                  disabled={s.skip || s.appendix}
                  checked={mainSlide(s, m)}
                  onChange={(ev) =>
                    change(s, {
                      exclude: ev.target.checked
                        ? s.exclude?.filter((v) => v !== m)
                        : [...(s.exclude ?? []), m],
                    })
                  }
                />
              ))}
              <input
                type="checkbox"
                aria-label={i + 1 + "枚目 補足"}
                disabled={s.skip}
                checked={!!s.appendix}
                onChange={(ev) => change(s, { appendix: ev.target.checked })}
              />
              <input
                type="number"
                min="0"
                max="3600"
                aria-label={i + 1 + "枚目 目標秒数"}
                value={s.seconds || ""}
                placeholder="—"
                onChange={(ev) =>
                  change(s, {
                    seconds: Math.max(
                      0,
                      Math.min(3600, Math.round(+ev.target.value)),
                    ),
                  })
                }
              />
              <span>{s.practice == null ? "—" : clock(s.practice)}</span>
            </div>
          ))}
        </div>
        <small>
          各列で本編に含めるページを選択。補足資料は発表中に Q
          で開けます。リハーサルを終了すると各ページの滞在時間を記録します。
        </small>
        <div className="researchActions">
          <b />
          <button
            disabled={!selected.length}
            className="primary"
            onClick={() =>
              save({ ...deck, minutes: minutes || undefined, slides })
            }
          >
            発表に適用
          </button>
        </div>
      </section>
    </div>
  );
}
