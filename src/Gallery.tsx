import { useState } from "react";
import { Check, X, Plus, PanelsTopLeft } from "lucide-react";
import { type Slide, type Deck, blank } from "./model";
import { resizePage } from "./masters";
import { Render } from "./Visual";
import { collections } from "./templates";
import { palettes, themed, themeNames } from "./themes";

function Preview({ slide }: { slide: Slide }) {
  return (
    <div className="preview" aria-hidden="true">
      <div
        className="paper"
        style={{
          width: 1280,
          transform: "scale(calc(100cqw / 1280px))",
          background: slide.bg,
        }}
      >
        <Render s={slide} />
      </div>
    </div>
  );
}

export function Gallery({
  width,
  close,
  add,
  create,
}: {
  width: number;
  close: () => void;
  add: (s: Slide) => void;
  create: (d: Deck) => void;
}) {
  const [sets] = useState(() => collections.map((entry) => entry.build()));
  const [selected, select] = useState(0);
  const [palette, setPalette] = useState(collections[0].palette);
  const { title } = collections[selected];
  const slides = sets[selected].map((s) => themed(s, palettes[palette]));

  function insert(s: Slide) {
    add(resizePage(s, width / 1280));
    close();
  }

  return (
    <div className="overlay" onClick={close}>
      <section
        className="gallery"
        role="dialog"
        aria-modal="true"
        aria-label="テンプレート"
        onClick={(ev) => ev.stopPropagation()}
      >
        <h3>
          <PanelsTopLeft />
          テンプレート
          <b />
          <button title="閉じる" onClick={close}>
            <X />
          </button>
        </h3>
        <div
          className="collectionGrid"
          role="group"
          aria-label="デザインを選択"
        >
          {collections.map((entry, i) => (
            <button
              key={entry.title}
              aria-pressed={selected === i}
              onClick={() => {
                select(i);
                setPalette(entry.palette);
              }}
            >
              <Preview slide={themed(sets[i][0], palettes[entry.palette])} />
              <span>{entry.title}</span>
            </button>
          ))}
        </div>
        <div className="galleryDetail">
          <div className="galleryActions">
            <strong>{title}</strong>
            <button
              className="primary"
              onClick={() => create({ ...blank(), slides, title, palette })}
            >
              <Plus />全{slides.length}枚で新規作成
            </button>
          </div>
          <div className="swatches" role="group" aria-label="配色">
            {palettes.map(([c], i) => (
              <button
                key={c}
                title={themeNames[i]}
                aria-pressed={palette === i}
                style={{ background: c }}
                onClick={() => setPalette(i)}
              >
                {palette === i && <Check />}
              </button>
            ))}
          </div>
          <div className="galleryHint">
            クリックして現在のスライドの次に挿入
          </div>
          <div
            className={slides.length === 5 ? "templates featured" : "templates"}
            key={title}
          >
            {slides.map((s) => (
              <button key={s.id} onClick={() => insert(s)}>
                <Preview slide={s} />
                <div className="row">
                  {s.name}
                  <Plus size={16} />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
