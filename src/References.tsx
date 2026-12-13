import { useRef, useState } from "react";
import {
  BookOpen,
  FileUp,
  Pencil,
  Plus,
  Quote,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { Deck, Reference, Item } from "./model";
import { lookup } from "./lookup";
import { compose } from "./masters";
import {
  bibliography,
  cited,
  footnote,
  normalizeDoi,
  referenceKey,
  uniqueReferences,
  updateReference,
} from "./bibliography";
import "./research.css";

const fields = {
  title: "タイトル",
  authors: "著者（カンマ区切り）",
  year: "出版年",
  journal: "掲載誌・会議名",
  doi: "DOI",
};
const empty: Reference = {
  title: "",
  authors: "",
  year: "",
  journal: "",
  doi: "",
};

export function References({
  deck,
  index,
  colors,
  save,
  insert,
  close,
}: {
  deck: Deck;
  index: number;
  colors: string[];
  save: (next: Deck, index?: number) => void;
  insert: (t: Item) => void;
  close: () => void;
}) {
  const [mode, setMode] = useState<"library" | "manual" | "bib">("library");
  const [editing, edit] = useState<Reference>();
  const [draft, setDraft] = useState(empty);
  const [bib, write] = useState("");
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLElement>(null);
  const [query, search] = useState("");
  const [results, setResults] = useState<Reference[]>([]);
  async function find() {
    setBusy(true);
    warn("");
    notify("");
    setResults([]);
    try {
      const matches = await lookup(query.trim());
      setResults(matches);
      if (!matches.length) warn("一致する文献がありません。");
    } catch {
      warn("書誌情報を取得できません。入力とネットワークを確認してください。");
    } finally {
      setBusy(false);
    }
  }
  const [report, notify] = useState("");
  const [error, warn] = useState("");
  const [usedOnly, filter] = useState(true);
  const used = cited(deck, true);
  const linked = cited(deck, false);
  const inUseKeys = new Set(linked.map(referenceKey));
  const refs = uniqueReferences([...(deck.references ?? []), ...linked]);
  const matches = refs.filter((ref) =>
    Object.values(ref)
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const selected = usedOnly ? used : refs;
  function change(view: typeof mode, ref?: Reference) {
    setMode(view);
    warn("");
    notify("");
    edit(ref);
    setDraft(ref ?? empty);
    setResults([]);
    search("");
  }
  function addReference() {
    const ref = { ...draft, doi: normalizeDoi(draft.doi) };
    for (const key of Object.keys(fields) as (keyof Reference)[])
      ref[key] = ref[key].trim();
    if (!ref.title) return warn("タイトルを入力してください。");
    if (ref.doi && !/^10\.\d{4,9}\/\S+$/i.test(ref.doi))
      return warn("DOI または doi.org のURLを入力してください。");
    if (
      refs.some((v) => v !== editing && referenceKey(v) === referenceKey(ref))
    )
      return warn("登録済みの文献です。");
    let next = deck;
    try {
      if (editing) next = updateReference(deck, editing, ref);
    } catch (err) {
      return warn(err instanceof Error ? err.message : String(err));
    }
    save({
      ...next,
      references: editing
        ? refs.map((v) => (v === editing ? ref : v))
        : [ref, ...refs],
    });
    change("library");
    notify(editing ? "文献を更新しました。" : "文献を追加しました。");
  }
  async function importBib() {
    setBusy(true);
    try {
      const { parseBibliography } = await import("./bibtex");
      if (!dialog.current) return;
      const entries = parseBibliography(bib);
      const valid = entries.filter((v) => v.title);
      if (!valid.length) throw Error();
      const references = uniqueReferences([...refs, ...valid]);
      const count = references.length - refs.length;
      if (count) save({ ...deck, references });
      write("");
      change("library");
      notify(
        count +
          " 件を追加、重複 " +
          (valid.length - count) +
          " 件、タイトルなし " +
          (entries.length - valid.length) +
          " 件をスキップしました。",
      );
    } catch {
      warn(
        "タイトルを含む BibTeX または CSL JSON を選択してください。入力形式を確認してください。",
      );
    } finally {
      setBusy(false);
    }
  }
  function place(ref?: Reference, numbered = false) {
    try {
      if (ref)
        insert(footnote(ref, compose(deck, index), deck.width, numbered));
      else {
        const pages = bibliography(selected, deck.width, colors);
        save(
          { ...deck, slides: [...deck.slides, ...pages] },
          deck.slides.length,
        );
      }
      close();
    } catch (err) {
      warn(String(err instanceof Error ? err.message : err));
    }
  }
  return (
    <div className="overlay">
      <section
        ref={dialog}
        className="researchDialog"
        role="dialog"
        aria-modal="true"
        aria-label="文献・引用"
      >
        <h3>
          <BookOpen />
          文献・引用 <small>{refs.length} 件</small>
          <b />
          <button title="閉じる" onClick={close}>
            <X />
          </button>
        </h3>
        {mode === "library" ? (
          <>
            <div className="researchActions">
              <label className="refQuery">
                <Search />
                <input
                  autoFocus
                  placeholder="タイトル・DOI・arXiv ID"
                  disabled={busy}
                  value={query}
                  onChange={(ev) => {
                    setResults([]);
                    search(ev.target.value);
                  }}
                />
              </label>
              <button
                disabled={busy || !query.trim()}
                title="入力した検索語を Crossref または DataCite に送信"
                onClick={find}
              >
                {busy ? "検索中…" : "オンライン検索"}
              </button>
              <button disabled={busy} onClick={() => change("bib")}>
                <FileUp />
                BibTeX 読み込み
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={() => change("manual")}
              >
                <Plus />
                手入力
              </button>
            </div>
            {report && <div role="status">{report}</div>}
            <div className="researchList">
              {results.map((ref, i) => (
                <div key={i} className="refRow">
                  <div className="refInfo">
                    <strong>{ref.title}</strong>
                    <div>
                      {ref.authors} · {ref.year}
                    </div>
                    <small>{ref.doi}</small>
                  </div>
                  <button
                    onClick={() => {
                      change("manual");
                      setDraft(ref);
                    }}
                  >
                    確認して追加
                  </button>
                </div>
              ))}
              {!results.length && !matches.length && (
                <div className="researchEmpty">
                  {refs.length
                    ? "一致する文献がありません。"
                    : "BibTeX または手入力で文献を追加すると、スライドに出典を挿入できます。"}
                </div>
              )}
              {matches.map((ref) => {
                const key = referenceKey(ref);
                const inUse = inUseKeys.has(key);
                return (
                  <div key={key} className="refRow">
                    <div className="refInfo">
                      <strong>{ref.title}</strong>
                      <div>
                        {[ref.authors, ref.year, ref.journal]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                      {ref.doi && <small>doi:{ref.doi}</small>}
                    </div>
                    <button
                      title="文献を編集"
                      onClick={() => change("manual", ref)}
                    >
                      <Pencil />
                    </button>
                    <button
                      title={
                        inUse
                          ? "引用を削除すると文献を削除できます"
                          : "文献を削除"
                      }
                      disabled={inUse}
                      onClick={() => {
                        save({
                          ...deck,
                          references: refs.filter((r) => r !== ref),
                        });
                        notify("文献を削除しました。");
                      }}
                    >
                      <Trash2 />
                    </button>
                    <button
                      title="引用順に採番し、発表・出力時に文献一覧を自動生成"
                      onClick={() => place(ref, true)}
                    >
                      番号引用
                    </button>
                    <button className="active" onClick={() => place(ref)}>
                      <Quote />
                      引用
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="researchActions">
              <select
                aria-label="参考文献の範囲"
                value={usedOnly ? "used" : "all"}
                onChange={(ev) => filter(ev.target.value === "used")}
              >
                <option value="used">
                  発表に使う引用のみ（{used.length} 件）
                </option>
                <option value="all">全ての文献（{refs.length} 件）</option>
              </select>
              <b />
              <button
                className="primary"
                disabled={!selected.length}
                onClick={() => place()}
              >
                末尾に参考文献を追加
              </button>
            </div>
            <small>
              番号引用は発表・PDF・PPTX
              の末尾に引用順の一覧を自動生成します。手動で追加した一覧は固定です。
            </small>
          </>
        ) : (
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              if (!busy) mode === "bib" ? importBib() : addReference();
            }}
          >
            {mode === "bib" ? (
              <>
                <label>
                  ファイルを選択（BibTeX・Zotero の CSL JSON）
                  <input
                    type="file"
                    disabled={busy}
                    accept=".bib,.bibtex,.txt,.json"
                    onChange={async (ev) => {
                      const file = ev.target.files?.[0];
                      if (!file) return;
                      ev.target.value = "";
                      setBusy(true);
                      try {
                        write(await file.text());
                        warn("");
                      } catch {
                        warn("ファイルを読み込めませんでした。");
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                </label>
                <label>
                  BibTeX を貼り付け
                  <textarea
                    autoFocus
                    disabled={busy}
                    placeholder="@article{…}"
                    value={bib}
                    onChange={(ev) => write(ev.target.value)}
                  />
                </label>
              </>
            ) : (
              (Object.keys(fields) as (keyof Reference)[]).map((k) => (
                <label key={k}>
                  {fields[k]}
                  <input
                    autoFocus={k === "title"}
                    required={k === "title"}
                    value={draft[k]}
                    onChange={(ev) =>
                      setDraft({ ...draft, [k]: ev.target.value })
                    }
                  />
                </label>
              ))
            )}
            <div className="researchActions">
              <button
                type="button"
                disabled={busy}
                onClick={() => change("library")}
              >
                キャンセル
              </button>
              <b />
              <button
                className="primary"
                disabled={busy || (mode === "bib" && !bib.trim())}
              >
                {mode === "bib"
                  ? "取り込む"
                  : editing
                    ? "文献を更新"
                    : "文献を追加"}
              </button>
            </div>
          </form>
        )}
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
      </section>
    </div>
  );
}
