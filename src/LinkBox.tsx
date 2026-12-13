import { actions, jumpAction, jumpPrefix } from "./navigation";
import { hasText } from "./diagram";
import { useState } from "react";
import { Link, Unlink } from "lucide-react";
import { EditorDialog } from "./EditorDialog";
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
  const [mode, tab] = useState(
    jumpAction(link) ? "action" : link.startsWith("#") ? "page" : "web",
  );
  const valid =
    mode === "action"
      ? !!jumpAction(link)
      : mode === "page"
        ? deck.slides.some((s) => !s.skip && "#" + s.id === link)
        : /^https?:\/\/[^\s]+$/i.test(link) && URL.canParse(link);
  return (
    <EditorDialog
      title="リンク"
      className="linkDialog"
      icon={Link}
      close={close}
      dismissOnBackdrop
    >
      <form
        className="linkForm"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (valid) save(link);
        }}
      >
        <div className="dialogTabs">
          <button
            type="button"
            className={mode === "web" ? "active" : ""}
            aria-pressed={mode === "web"}
            onClick={() => {
              tab("web");
              set("");
            }}
          >
            ウェブ
          </button>
          <button
            type="button"
            className={mode === "page" ? "active" : ""}
            aria-pressed={mode === "page"}
            onClick={() => {
              tab("page");
              set("");
            }}
          >
            この資料
          </button>
          <button
            type="button"
            className={mode === "action" ? "active" : ""}
            aria-pressed={mode === "action"}
            onClick={() => {
              tab("action");
              set(jumpPrefix + "nextslide");
            }}
          >
            動作
          </button>
        </div>
        {mode === "action" ? (
          <select
            aria-label="クリック時の動作"
            value={link}
            onChange={(ev) => set(ev.target.value)}
          >
            {Object.entries(actions).map(([key, label]) => (
              <option key={key} value={jumpPrefix + key}>
                {label}
              </option>
            ))}
          </select>
        ) : mode === "page" ? (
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
            aria-label="リンク先 URL"
            value={link}
            placeholder="https://"
            onChange={(ev) => set(ev.target.value.trim())}
          />
        )}
        <div className="dialogActions">
          {target.link && (
            <button type="button" onClick={() => save()}>
              <Unlink />
              リンクを解除
            </button>
          )}
          <b />
          <button type="button" onClick={close}>
            キャンセル
          </button>
          <button className="primary" disabled={!valid}>
            適用
          </button>
        </div>
      </form>
    </EditorDialog>
  );
}
