import { Slider } from "./Slider";
import { hasText } from "./diagram";
import { compose } from "./masters";
import { useEffect, useState } from "react";
import {
  Check,
  Clock3,
  Copy,
  Download,
  FilePlus2,
  Files,
  History,
  Import,
  Plus,
  Search,
  X,
} from "lucide-react";
import { type Deck, uid, blank } from "./model";
import { MacroContext } from "./Formula";
import { Render } from "./Visual";
import { download, pack } from "./files";
import {
  checkpoint,
  findDocuments,
  historyOf,
  type Version,
  type DocumentRef,
} from "./vault";
import "./library.css";
const stamp = (v: number) =>
  v
    ? new Date(v).toLocaleString("ja-JP", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
function changes(before: Deck, after: Deck) {
  const original = new Map(before.slides.map((v, i) => [v.id, { v, i }]));
  const lines: string[] = [];
  if (before.macros !== after.macros) lines.push("共有マクロ変更");
  if (before.paper !== after.paper || before.width !== after.width)
    lines.push("用紙サイズ変更");
  if (before.minutes !== after.minutes) lines.push("発表時間変更");
  after.slides.forEach((s, i) => {
    const prev = original.get(s.id);
    original.delete(s.id);
    const prefix = i + 1 + "枚目　";
    if (!prev) {
      lines.push(prefix + "追加");
      return;
    }
    if (prev.i !== i) lines.push(prefix + (prev.i + 1) + "枚目から移動");
    if (
      s.appendix !== prev.v.appendix ||
      s.seconds !== prev.v.seconds ||
      s.skip !== prev.v.skip ||
      JSON.stringify(s.exclude) !== JSON.stringify(prev.v.exclude)
    )
      lines.push(prefix + "発表プラン変更");
    if (s.notes !== prev.v.notes) lines.push(prefix + "ノート変更");
    const items = new Map(prev.v.items.map((t) => [t.id, t]));
    for (const t of s.items) {
      const old = items.get(t.id);
      items.delete(t.id);
      if (!old) lines.push(prefix + t.kind + " 追加");
      else if (
        t.kind !== "image" &&
        t.kind !== "simulation" &&
        t.value !== old.value
      )
        lines.push(
          prefix + old.value.slice(0, 70) + " → " + t.value.slice(0, 70),
        );
      else if (JSON.stringify(t) !== JSON.stringify(old))
        lines.push(prefix + t.kind + " 変更");
    }
    if (items.size) lines.push(prefix + items.size + " 要素を削除");
    if (s.bg !== prev.v.bg || s.masterId !== prev.v.masterId)
      lines.push(prefix + "背景・マスター変更");
  });
  for (const { i } of original.values()) lines.push(i + 1 + "枚目　削除");
  return lines;
}
function Cover({ d, page = 0 }: { d: Deck; page?: number }) {
  const s = compose(d, page);
  return (
    <div
      className="libraryCover"
      style={{ aspectRatio: d.width + "/720", background: s.bg }}
    >
      <div
        className="paper"
        style={{
          width: d.width,
          transform: "scale(calc(100cqw / " + d.width + "px))",
        }}
      >
        <MacroContext value={d.macros ?? ""}>
          <Render s={s} />
        </MacroContext>
      </div>
    </div>
  );
}
type Props = {
  current: Deck;
  versions: boolean;
  close: () => void;
  open: (d: Deck, existing?: DocumentRef) => void;
  insert: (d: Deck) => void;
};
export function Library({ current, versions, close, open, insert }: Props) {
  const [history, tab] = useState(versions);
  const [docs, list] = useState<DocumentRef[]>([]),
    [snaps, show] = useState<Version[]>([]);
  const [query, filter] = useState(""),
    [label, name] = useState(""),
    [error, fail] = useState(""),
    [loading, wait] = useState(true);
  const [page, view] = useState(0),
    [selected, choose] = useState(0);
  useEffect(() => {
    let active = true;
    wait(true);
    const read = history
      ? historyOf(current.id).then((entries) => {
          if (active) show(entries);
        })
      : findDocuments().then((entries) => {
          if (active) list(entries);
        });
    read
      .catch(() => fail("保存した資料を読み込めませんでした"))
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, [current.id, history]);
  const match = docs.filter(
    ({ deck }) =>
      !query ||
      deck.title.toLowerCase().includes(query.toLowerCase()) ||
      deck.slides.some(
        (s) =>
          s.notes.toLowerCase().includes(query.toLowerCase()) ||
          s.items.some(
            (e) =>
              hasText(e) && e.value.toLowerCase().includes(query.toLowerCase()),
          ),
      ),
  );
  const snap = snaps[selected];
  async function save() {
    wait(true);
    try {
      await checkpoint(current, label.trim() || current.title || "無題");
      show(await historyOf(current.id));
      choose(0);
      view(0);
      name("");
      fail("");
    } catch {
      fail("履歴を保存できません。ブラウザの空き容量をご確認ください。");
    } finally {
      wait(false);
    }
  }
  function duplicate(d: Deck, suffix = "コピー") {
    open({ ...d, id: uid(), title: d.title + "（" + suffix + "）" });
  }
  return (
    <div className="overlay" onClick={close}>
      <section
        className="libraryDialog"
        role="dialog"
        aria-label="ライブラリ"
        onClick={(a) => a.stopPropagation()}
      >
        <div className="libraryHeader dialogTabs">
          <button
            aria-pressed={!history}
            className={!history ? "active" : ""}
            onClick={() => tab(false)}
          >
            <Files />
            この端末の資料
          </button>
          <button
            aria-pressed={history}
            className={history ? "active" : ""}
            onClick={() => tab(true)}
          >
            <History />
            変更履歴
          </button>
          <b />
          <button title="閉じる" onClick={close}>
            <X />
          </button>
        </div>
        {error && <div role="alert">{error}</div>}
        {!history ? (
          <>
            <div className="libraryActions">
              <label>
                <Search />
                <input
                  autoFocus
                  placeholder="タイトル・本文・ノートを検索"
                  value={query}
                  onChange={(a) => filter(a.target.value)}
                />
              </label>
              <button className="primary" onClick={() => open(blank())}>
                <FilePlus2 />
                新規作成
              </button>
            </div>
            <div className="libraryGrid">
              {match.map((v) => {
                const d = v.deck;
                return (
                  <div className="libraryTile" key={d.id}>
                    <button
                      className="openDeck"
                      onClick={() =>
                        d.id === current.id ? close() : open(d, v)
                      }
                    >
                      <div className="coverSpace">
                        <Cover d={d} />
                      </div>
                      <strong>
                        {d.id === current.id && <Check />}
                        {d.title || "無題"}
                      </strong>
                    </button>
                    <div className="row">
                      <small>
                        {d.slides.length}枚　{stamp(v.modified)}
                      </small>
                      <b />
                      <button title="コピーを作成" onClick={() => duplicate(d)}>
                        <Copy />
                      </button>
                      <button title="ページを挿入" onClick={() => insert(d)}>
                        <Import />
                      </button>
                      <button
                        title="ファイルを保存"
                        onClick={() => download(pack(d), d.title + ".lamina")}
                      >
                        <Download />
                      </button>
                    </div>
                  </div>
                );
              })}
              {!loading && !match.length && (
                <small>一致する資料がありません</small>
              )}
            </div>
          </>
        ) : (
          <>
            <form
              className="libraryActions"
              onSubmit={(ev) => {
                ev.preventDefault();
                save();
              }}
            >
              <label>
                <Clock3 />
                <input
                  placeholder="この版の名前"
                  maxLength={100}
                  value={label}
                  onChange={(a) => name(a.target.value)}
                />
              </label>
              <button className="primary" type="submit" disabled={loading}>
                <Plus />
                現在の版を保存
              </button>
            </form>
            <div className="versionArea">
              <div className="versionList">
                {snaps.map((v, i) => (
                  <button
                    key={v.revision}
                    className={selected === i ? "active" : ""}
                    onClick={() => {
                      choose(i);
                      view(0);
                    }}
                  >
                    <strong>{v.label}</strong>
                    <small>
                      {stamp(v.modified)}　{v.deck.slides.length}枚
                    </small>
                  </button>
                ))}
              </div>
              {snap ? (
                <div className="versionPreview">
                  <details className="differences">
                    <summary>
                      現在の資料との差分（ページ・要素・ノート）
                    </summary>
                    {changes(snap.deck, current).map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </details>
                  <div className="versionPaper">
                    <Cover d={snap.deck} page={page} />
                  </div>
                  <div className="row">
                    <Slider
                      aria-label="プレビューページ"

                      value={page}
                      max={snap.deck.slides.length - 1}
                      onChange={(ev) => view(+ev.target.value)}
                    />
                    <span>
                      {page + 1} / {snap.deck.slides.length}
                    </span>
                    <b />
                    <button
                      title="この版をダウンロード"
                      onClick={() =>
                        download(pack(snap.deck), snap.label + ".lamina")
                      }
                    >
                      <Download />
                    </button>
                    <button
                      className="primary"
                      onClick={() => duplicate(snap.deck, "復元")}
                    >
                      <Copy />
                      コピーとして復元
                    </button>
                  </div>
                </div>
              ) : (
                !loading && <small>まだ変更履歴がありません</small>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
