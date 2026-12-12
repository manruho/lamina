import { hasText } from "./diagram";
import { useState } from "react";
import { Link, Unlink, X } from "lucide-react";
import type { Item, Deck } from "./model";
export function LinkBox({
  deck,
  target,
  close,
  save,
}: {
  deck: Deck;
  target: Item;
  close: () => void;
  save: (link?: string) => void;
}) {
  const [link, set] = useState(target.link ?? "");
  const [page, tab] = useState(link.startsWith("#"));
  const valid = page
    ? deck.slides.some((s) => !s.skip && "#" + s.id === link)
    : /^https?:\/\/[^\s]+$/i.test(link) && URL.canParse(link);
  return (
    <div className="overlay" onClick={close}>
      <section onClick={(ev) => ev.stopPropagation()}>
        <h3>
          <Link />
          リンク
          <b />
          <button title="閉じる" onClick={close}>
            <X />
          </button>
        </h3>
        <form
          className="linkForm"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (valid) save(link);
          }}
        >
          <div className="row">
            <button
              type="button"
              className={!page ? "active" : ""}
              onClick={() => {
                tab(false);
                set("");
              }}
            >
              ウェブ
            </button>
            <button
              type="button"
              className={page ? "active" : ""}
              onClick={() => {
                tab(true);
                set("");
              }}
            >
              この資料
            </button>
          </div>
          {page ? (
            <select
              aria-label="リンク先スライド"
              value={link}
              onChange={(ev) => set(ev.target.value)}
            >
              <option value="">スライドを選択</option>
              {deck.slides.map((s, i) => (
                <option disabled={s.skip} key={s.id} value={"#" + s.id}>
                  {i + 1}.{" "}
                  {s.items
                    .find((t) => hasText(t) && t.value && !t.hidden)
                    ?.value.slice(0, 30)}
                </option>
              ))}
            </select>
          ) : (
            <input
              autoFocus
              type="url"
              value={link}
              placeholder="https://"
              onChange={(ev) => set(ev.target.value.trim())}
            />
          )}
          <div className="row">
            {target.link && (
              <button type="button" onClick={() => save()}>
                <Unlink />
                リンクを解除
              </button>
            )}
            <b />
            <button className="primary" disabled={!valid}>
              適用
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
