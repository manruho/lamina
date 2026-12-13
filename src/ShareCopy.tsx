import { useState, useRef } from "react";
import { Dialog } from "./DeckTools";
import { type Deck, type Slide, type Item, uid } from "./model";
import { selectedShows } from "./masters";
import { renumber } from "./numbering";
import { download, pack, valid } from "./files";
import { decodePhoto, photoCanvas } from "./PhotoLab";

const options = {
  notes: "発表者ノート",
  questions: "想定質問と回答メモ",
  snapshots: "論文の元ページ画像（切り抜きと出典は保持）",
  comments: "コメント",
  skipped: "非表示スライド",
  hidden: "非表示オブジェクト",
  masters: "残すページで未使用のマスター",
  practice: "リハーサルの実測時間",
  references: "文献ライブラリ（本文の引用は保持）",
};
type Option = keyof typeof options;
const eligible = (t: Item) =>
  t.kind === "image" && /^data:image\/(jpeg|jpg|png);/.test(t.value);

async function reduceImages(
  deck: Deck,
  limit: number,
  progress: (n: number) => void,
  active: () => boolean,
) {
  let count = 0;
  for (const page of [...deck.slides, ...(deck.masters ?? [])]) {
    for (const t of page.items) {
      if (!active()) return;
      if (!eligible(t)) continue;
      progress(++count);
      const image = await decodePhoto(t.value);
      const canvas = photoCanvas(image, limit);
      const value = canvas.toDataURL("image/webp", 0.84);
      if (value.startsWith("data:image/") && value.length < t.value.length)
        t.value = value;
    }
  }
}

export function ShareCopy({ deck, close }: { deck: Deck; close: () => void }) {
  const pages = [...deck.slides, ...(deck.masters ?? [])];
  const objects = pages.flatMap((s) => s.items);
  const [omit, toggle] = useState<Record<Option, boolean>>({
    notes: true,
    questions: true,
    snapshots: true,
    comments: true,
    skipped: true,
    hidden: true,
    masters: true,
    practice: true,
    references: true,
  });
  const kept = deck.slides.filter((s) => !omit.skipped || !s.skip);
  const used = new Set(kept.map((s) => s.masterId));
  const counts = {
    questions: pages.reduce((n, s) => n + (s.questions?.length ?? 0), 0),
    snapshots: objects.filter((t) => t.paperSource).length,
    notes: pages.filter((s) => s.notes).length,
    comments: pages.reduce((n, s) => n + (s.comments?.length ?? 0), 0),
    skipped: deck.slides.filter((s) => s.skip).length,
    hidden: objects.filter((t) => t.hidden).length,
    masters: deck.masters?.filter((m) => !used.has(m.id)).length ?? 0,
    practice: pages.filter((s) => s.practice != null).length,
    references: deck.references?.length ?? 0,
  };
  const [limit, resize] = useState(0);
  const [progress, report] = useState("");
  const [message, status] = useState("");
  const form = useRef<HTMLFieldSetElement>(null);
  const imageCount = objects.filter(eligible).length;
  async function save() {
    report("コピーを準備中");
    status("");
    const visible = new Set(kept.map((s) => "#" + s.id));
    function clean(s: Slide) {
      const items = s.items
        .filter((t) => !omit.hidden || !t.hidden)
        .map((t) => ({
          ...t,
          paperSource: omit.snapshots ? undefined : t.paperSource,
          link:
            t.link?.startsWith("#") && !visible.has(t.link)
              ? undefined
              : t.link,
        }));
      // Preserve the rendered line even when one of its endpoints was removed.
      const retained = new Set(items.map((t) => t.id));
      for (const t of items) {
        if (t.from && t.to && (!retained.has(t.from) || !retained.has(t.to))) {
          t.from = undefined;
          t.to = undefined;
        }
      }
      return {
        ...s,
        items,
        notes: omit.notes ? "" : s.notes,
        questions: omit.questions ? undefined : s.questions,
        comments: omit.comments ? undefined : s.comments,
        practice: omit.practice ? undefined : s.practice,
      };
    }
    try {
      const copy = renumber({
        ...deck,
        id: uid(),
        slides: kept.map(clean),
        shows: selectedShows(deck, kept),
        masters: deck.masters
          ?.filter((m) => !omit.masters || used.has(m.id))
          .map(clean),
        defaultMaster:
          omit.masters && !used.has(deck.defaultMaster)
            ? undefined
            : deck.defaultMaster,
        references: omit.references ? undefined : deck.references,
      });
      if (limit)
        await reduceImages(
          copy,
          limit,
          (n) => report("画像を圧縮中 " + n + " 枚目"),
          () => !!form.current,
        );
      if (!form.current) return;
      if (!valid(copy)) throw Error();
      const file = pack(copy);
      download(file, deck.title + "-配布用.lamina");
      status(
        kept.length +
          " 枚・" +
          (file.size / 1024 / 1024).toFixed(2) +
          " MiB のコピーを保存しました",
      );
    } catch {
      status("コピーを作成できませんでした。画像と設定を確認してください。");
    } finally {
      report("");
    }
  }
  return (
    <Dialog title="配布用コピー" close={close}>
      <h4>コピーから取り除く項目</h4>
      <fieldset
        ref={form}
        className="copyChoices"
        disabled={!!progress}
        onChange={() => status("")}
      >
        {(Object.keys(options) as Option[]).map((k) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={omit[k]}
              onChange={(e) => toggle({ ...omit, [k]: e.target.checked })}
            />
            {options[k]}
            <b />
            <span>{counts[k]}</span>
          </label>
        ))}
        <label>
          画像の圧縮
          <select
            value={limit}
            disabled={!imageCount}
            onChange={(e) => resize(+e.target.value)}
          >
            <option value={0}>元の画像を保持</option>
            {[2560, 1920, 1280, 800].map((px) => (
              <option key={px} value={px}>
                長辺 {px} px まで
              </option>
            ))}
          </select>
        </label>
      </fieldset>
      <p>
        編集できる Lamina
        ファイルを別名で保存します。切り抜きの外側や、挿入済みのサムネイルに写っている内容も含みます。
      </p>
      {limit > 0 && <p>JPEG・PNG は容量が減る場合に静止画に変換します。</p>}
      <div className="dialogActions">
        <span role="status">{progress || message || kept.length + " 枚"}</span>
        <b />
        <button
          className="primary"
          disabled={!kept.length || !!progress}
          onClick={save}
        >
          コピーを保存
        </button>
      </div>
    </Dialog>
  );
}
