import { useState, type ReactNode } from "react";
import {
  X,
  ArrowUp,
  ArrowDown,
  Trash2,
  MessageSquare,
  Check,
  Play,
  Plus,
} from "lucide-react";
import {
  type Deck,
  type Footer,
  type CommentThread,
  slideHeading,
  item,
  slide,
  uid,
  blue,
} from "./model";
import "./deckTools.css";

export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <div className="overlay" onClick={close}>
      <section
        className="deckTools"
        role="dialog"
        aria-label={title}
        onClick={(ev) => ev.stopPropagation()}
      >
        <h3>
          {title}
          <b />
          <button title="閉じる" onClick={close}>
            <X />
          </button>
        </h3>
        {children}
      </section>
    </div>
  );
}
export type DeckToolProps = {
  deck: Deck;
  n: number;
  close: () => void;
  save: (d: Deck, n?: number) => void;
};
export function FooterDialog({ deck, save, close }: DeckToolProps) {
  const [f, set] = useState<Footer>(
    deck.footer ?? {
      text: "",
      date: "",
      number: true,
      total: false,
      omitFirst: true,
      color: "#475979",
      start: 1,
    },
  );
  return (
    <Dialog title="日付とフッター" close={close}>
      <label>
        フッター
        <input
          value={f.text}
          maxLength={28}
          onChange={(ev) => set({ ...f, text: ev.target.value })}
        />
      </label>
      <label>
        日付
        <input
          value={f.date}
          maxLength={14}
          onChange={(ev) => set({ ...f, date: ev.target.value })}
        />
        <button
          onClick={() =>
            set({ ...f, date: new Date().toLocaleDateString("ja-JP") })
          }
        >
          今日
        </button>
      </label>
      <div className="row">
        <label>
          <input
            type="checkbox"
            checked={f.number}
            onChange={() => set({ ...f, number: !f.number })}
          />
          スライド番号
        </label>
        <label>
          開始番号
          <input
            type="number"
            min="0"
            max="9999"
            disabled={!f.number}
            value={f.start}
            onChange={(ev) =>
              set({
                ...f,
                start: Math.min(
                  9999,
                  Math.max(0, Math.floor(Number(ev.target.value))),
                ),
              })
            }
          />
        </label>
        <label>
          <input
            type="checkbox"
            disabled={!f.number}
            checked={f.total}
            onChange={() => set({ ...f, total: !f.total })}
          />
          最終番号も表示
        </label>
      </div>
      <div className="row">
        <label>
          <input
            type="checkbox"
            checked={f.omitFirst}
            onChange={() => set({ ...f, omitFirst: !f.omitFirst })}
          />
          表紙には表示しない
        </label>
        <b />
        <label>
          文字色
          <input
            type="color"
            value={f.color}
            onChange={(ev) => set({ ...f, color: ev.target.value })}
          />
        </label>
      </div>
      <div className="deckSample" style={{ color: f.color }}>
        <span>{f.date}</span>
        <span>{f.text}</span>
        <span>
          {f.number && f.start + (f.omitFirst ? 1 : 0)}
          {f.number && f.total && " / " + (f.start + deck.slides.length - 1)}
        </span>
      </div>
      <div className="row">
        <button
          disabled={!deck.footer}
          onClick={() => save({ ...deck, footer: undefined })}
        >
          すべて削除
        </button>
        <b />
        <button
          className="primary"
          onClick={() => save({ ...deck, footer: f })}
        >
          すべてに適用
        </button>
      </div>
    </Dialog>
  );
}

export function Sections({ deck, n, close, save }: DeckToolProps) {
  const [pages, set] = useState(deck.slides);
  const [sectionsOnly, filter] = useState(!!pages.some((s) => s.section));
  const targets = pages.filter((s) => !s.skip && (!sectionsOnly || s.section));
  function insert() {
    const toc = [];
    for (let i = 0; i < targets.length; i += 9) {
      const links = targets.slice(i, i + 9).map((s, j) => {
        const title = sectionsOnly ? s.section! : slideHeading(s);
        const label = Array.from(title)
          .slice(0, Math.floor((deck.width - 235) / 30))
          .join("");
        return {
          ...item(
            "text",
            80,
            146 + j * 55,
            deck.width - 160,
            48,
            String(i + j + 1).padStart(2, "0") + "     " + label,
            29,
            blue,
          ),
          link: "#" + s.id,
          inlineTex: false,
        };
      });
      toc.push(
        slide([
          item(
            "text",
            80,
            42,
            deck.width - 160,
            80,
            "目次",
            48,
            undefined,
            true,
          ),
          ...links,
        ]),
      );
    }
    save(
      {
        ...deck,
        slides: [...pages.slice(0, n + 1), ...toc, ...pages.slice(n + 1)],
      },
      n + 1,
    );
  }
  return (
    <Dialog title="セクションと目次" close={close}>
      <p>章の先頭になるページにセクション名を入力します。</p>
      <div className="deckList">
        {pages.map((s, i) => (
          <label key={s.id} className={i === n ? "selectedPage" : ""}>
            <span>
              {i + 1}. {slideHeading(s)}
            </span>
            <input
              aria-label={i + 1 + "枚目のセクション名"}
              placeholder="セクション名"
              value={s.section ?? ""}
              onChange={(ev) =>
                set(
                  pages.map((v) =>
                    s === v
                      ? { ...v, section: ev.target.value || undefined }
                      : v,
                  ),
                )
              }
            />
          </label>
        ))}
      </div>
      <label>
        <input
          type="checkbox"
          checked={sectionsOnly}
          onChange={() => filter(!sectionsOnly)}
        />
        セクションだけを目次に含める
      </label>
      <div className="row">
        <button disabled={!targets.length} onClick={insert}>
          リンク付き目次を{n + 1}枚目の後に挿入
        </button>
        <b />
        <button
          className="primary"
          onClick={() => save({ ...deck, slides: pages })}
        >
          セクションを保存
        </button>
      </div>
    </Dialog>
  );
}

export function Comments({
  deck,
  n,
  close,
  save,
  go,
}: DeckToolProps & { go: (n: number) => void }) {
  const [author, name] = useState("");
  const [reply, to] = useState<CommentThread>();
  const [body, write] = useState("");
  const [all, scope] = useState(false);
  const [resolved, include] = useState(false);
  const page = deck.slides[n];
  const threads = deck.slides.flatMap((s, i) =>
    all || n === i
      ? (s.comments ?? [])
          .filter((t) => resolved || !t.resolved)
          .map((t) => ({ t, i }))
      : [],
  );
  function update(i: number, comments: CommentThread[]) {
    save(
      {
        ...deck,
        slides: deck.slides.map((s, j) => (i === j ? { ...s, comments } : s)),
      },
      i,
    );
    to(undefined);
    write("");
  }
  return (
    <Dialog title="コメント" close={close}>
      <div className="row">
        <label>
          <input type="checkbox" checked={all} onChange={() => scope(!all)} />
          全スライド
        </label>
        <label>
          <input
            type="checkbox"
            checked={resolved}
            onChange={() => include(!resolved)}
          />
          解決済みも表示
        </label>
      </div>
      <div className="deckList">
        {!threads.length && <p>コメントはありません</p>}
        {threads.map(({ t, i }) => {
          const list = deck.slides[i].comments!;
          return (
            <article key={i + t.id}>
              <div className="row">
                <button
                  onClick={() => {
                    close();
                    go(i);
                  }}
                >
                  {i + 1}枚目へ
                </button>
                <b />
                <button
                  onClick={() =>
                    update(
                      i,
                      list.map((v) =>
                        v === t ? { ...v, resolved: !t.resolved } : v,
                      ),
                    )
                  }
                >
                  <Check />
                  {t.resolved ? "再開" : "解決"}
                </button>
                <button
                  title="スレッドを削除"
                  onClick={() =>
                    update(
                      i,
                      list.filter((v) => v !== t),
                    )
                  }
                >
                  <Trash2 />
                </button>
              </div>
              {t.messages.map((m, j) => (
                <div key={j}>
                  <small>
                    {m.author}　{new Date(m.time).toLocaleString("ja-JP")}
                  </small>
                  <p>{m.body}</p>
                </div>
              ))}
              {!t.resolved && (
                <button
                  onClick={() => {
                    go(i);
                    to(t);
                  }}
                >
                  <MessageSquare />
                  返信
                </button>
              )}
            </article>
          );
        })}
      </div>
      <label>
        {reply ? reply.messages[0].author + " に返信" : n + 1 + "枚目に追加"}
        <input
          placeholder="名前"
          value={author}
          maxLength={40}
          onChange={(ev) => name(ev.target.value)}
        />
      </label>
      <textarea
        aria-label="コメント本文"
        rows={3}
        value={body}
        onChange={(ev) => write(ev.target.value)}
        placeholder="コメントを入力"
      />
      <div className="row">
        {reply && <button onClick={() => to(undefined)}>返信をやめる</button>}
        <b />
        <button
          className="primary"
          disabled={!body.trim()}
          onClick={() => {
            const message = {
              author: author.trim() || "匿名",
              body: body.trim(),
              time: Date.now(),
            };
            const list = page.comments ?? [];
            update(
              n,
              reply
                ? list.map((t) =>
                    t === reply
                      ? { ...t, messages: [...t.messages, message] }
                      : t,
                  )
                : [
                    ...list,
                    { id: uid(), resolved: false, messages: [message] },
                  ],
            );
          }}
        >
          投稿
        </button>
      </div>
    </Dialog>
  );
}

export function Shows({
  deck,
  n,
  save,
  close,
  play,
}: DeckToolProps & { play: (ids: string[]) => void }) {
  const shows = deck.shows ?? [];
  const [index, select] = useState(shows.length ? 0 : shows.length);
  const [name, rename] = useState(shows[index]?.name ?? "");
  const [ids, set] = useState(shows[index]?.pages ?? []);
  const order = ids.flatMap((id) => {
    const i = deck.slides.findIndex((v) => v.id === id);
    return i >= 0 ? [i] : [];
  });
  const playable = order
    .filter((i) => !deck.slides[i].skip)
    .map((i) => deck.slides[i].id);
  function shift(j: number, by: number) {
    const arr = order.map((i) => deck.slides[i].id);
    arr.splice(j + by, 0, ...arr.splice(j, 1));
    set(arr);
  }
  return (
    <Dialog title="目的別スライドショー" close={close}>
      <div className="row">
        <select
          aria-label="目的別一覧"
          value={index}
          onChange={(ev) => {
            const i = Number(ev.target.value);
            select(i);
            rename(shows[i]?.name ?? "");
            set(shows[i]?.pages ?? []);
          }}
        >
          {shows.map((v, i) => (
            <option key={i} value={i}>
              {v.name}
            </option>
          ))}
          <option value={shows.length}>新規作成</option>
        </select>
        <input
          value={name}
          aria-label="ショー名"
          placeholder="ショー名"
          onChange={(ev) => rename(ev.target.value)}
        />
      </div>
      <div className="showLists">
        <div>
          <h4>資料内のスライド</h4>
          <div className="deckList">
            {deck.slides.map((s, i) => (
              <button
                key={s.id}
                disabled={s.skip || ids.includes(s.id)}
                onClick={() => set([...ids, s.id])}
              >
                <Plus />
                <span>
                  {i + 1}. {slideHeading(s)}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <h4>発表順</h4>
          <div className="deckList">
            {order.map((i, j) => {
              const s = deck.slides[i];
              return (
                <div key={s.id} className="row">
                  <span>
                    {i + 1}. {s.skip ? "（非表示）" : ""}
                    {slideHeading(s)}
                  </span>
                  <button
                    disabled={!j}
                    title="上へ"
                    onClick={() => shift(j, -1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    disabled={j === order.length - 1}
                    title="下へ"
                    onClick={() => shift(j, 1)}
                  >
                    <ArrowDown />
                  </button>
                  <button
                    title="発表順から削除"
                    onClick={() => set(ids.filter((id) => id !== s.id))}
                  >
                    <X />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="row">
        {shows[index] && (
          <button
            onClick={() =>
              save({ ...deck, shows: shows.filter((_, i) => i !== index) }, n)
            }
          >
            削除
          </button>
        )}
        <b />
        <button disabled={!playable.length} onClick={() => play(playable)}>
          <Play />
          この順で発表
        </button>
        <button
          className="primary"
          disabled={!name.trim() || !playable.length}
          onClick={() => {
            const next = shows.slice();
            next[index] = {
              name: name.trim(),
              pages: order.map((i) => deck.slides[i].id),
            };
            save({ ...deck, shows: next });
          }}
        >
          保存
        </button>
      </div>
    </Dialog>
  );
}

export function TimingDialog({ deck, n, save, close }: DeckToolProps) {
  const page = deck.slides[n];
  const [seconds, time] = useState<number | "">("");
  const [duration, transition] = useState(page.transitionDuration ?? 0.45);
  const [loop, repeat] = useState(!!deck.loop);
  function apply(all: boolean) {
    save({
      ...deck,
      loop,
      slides: deck.slides.map((s, i) =>
        all || i === n
          ? {
              ...s,
              ...(seconds !== "" && {
                advanceSeconds: seconds,
                timings: undefined,
              }),
              transitionDuration: duration,
            }
          : s,
      ),
    });
  }
  return (
    <Dialog title="自動送りと切り替え時間" close={close}>
      <label>
        切り替え効果の長さ（秒）
        <input
          type="number"
          min={0.1}
          max={10}
          step={0.1}
          value={duration}
          onChange={(ev) => transition(Number(ev.target.value))}
        />
      </label>
      <label>
        自動送りの間隔（秒）
        <input
          type="number"
          min={0}
          max={3600}
          step={0.1}
          value={seconds}
          placeholder={
            page.timings?.length ? "記録済み" : String(page.advanceSeconds ?? 0)
          }
          onChange={(ev) =>
            time(ev.target.value === "" ? "" : Number(ev.target.value))
          }
        />
      </label>
      <p>
        空欄なら各ページの記録を保持します。数値を入力するとクリックごとの記録を一律の間隔に置き換えます。0
        秒で手動に戻ります。
      </p>
      <label>
        <input type="checkbox" checked={loop} onChange={() => repeat(!loop)} />
        最後まで進んだら先頭から繰り返す
      </label>
      <div className="row">
        {[true, false].map((all) => (
          <button
            key={String(all)}
            className={all ? "" : "primary"}
            disabled={
              (seconds !== "" && (seconds < 0 || seconds > 3600)) ||
              duration < 0.1 ||
              duration > 10
            }
            onClick={() => apply(all)}
          >
            {all ? "すべてに適用" : "このページに適用"}
          </button>
        ))}
      </div>
    </Dialog>
  );
}
