import { DoiCheck } from "./DoiCheck";
import { cellReader } from "./CellLinks";
import { useEffect, useState } from "react";
import { CheckCircle2, ChevronRight, ListChecks, X } from "lucide-react";
import { mode } from "./Data";
import { hasText } from "./diagram";
import { formulaError } from "./Formula";
import { rotated } from "./geometry";
import { background } from "./masters";
import { slideHeading, type Deck, type Item } from "./model";
import { segments } from "./runs";

type Issue = {
  page: number;
  message: string;
  target?: Item;
  masterId?: string;
  minimum?: number;
  notes?: boolean;
};

function inspect(deck: Deck) {
  const issues: Issue[] = [];
  const readCell = cellReader(deck);
  const pages = document.querySelectorAll<HTMLElement>(".print > .paper");
  const visible = new Set(
    deck.slides.filter((s) => !s.skip).map((s) => "#" + s.id),
  );
  deck.slides.forEach((s, page) => {
    if (s.skip) return;
    const items = s.items.filter((t) => !t.hidden);
    if (!items.length) issues.push({ page, message: "本文の要素がありません" });
    if (!s.notes.trim())
      issues.push({ page, message: "発表者ノートが空です", notes: true });
    const common = background(deck, page).filter((t) => !t.hidden);
    [...common, ...items].forEach((t, index) => {
      const add = (message: string, minimum?: number) =>
        issues.push({
          page,
          target: t,
          message,
          minimum,
          masterId: index < common.length ? s.masterId : undefined,
        });
      if (
        index < common.length &&
        !deck.masters
          ?.find((m) => m.id === s.masterId)
          ?.items.some((v) => v.id === t.id)
      )
        return;
      if (t.cellLink && readCell(t.cellLink) !== t.value)
        add("数値の連携先がないか、表示値が一致しません");
      if (t.kind === "image" && !t.alt?.trim())
        add("画像の代替テキストがありません");
      const rect = rotated(t);
      if (t.xref && !t.link) add("相互参照の対象が見つかりません");
      const text = hasText(t) && !!t.value.trim();
      if (t.link?.startsWith("#") && !visible.has(t.link))
        add("リンク先が非表示または削除されています");
      if (
        rect.x < -1 ||
        rect.y < -1 ||
        rect.x + rect.w > deck.width + 1 ||
        rect.y + rect.h > 721
      )
        add("要素がスライドの外にはみ出しています");
      if (text || t.kind === "math") {
        const size =
          t.kind === "math"
            ? t.size
            : segments(t).reduce((v, r) => Math.min(v, r.size), Infinity);
        if (size < 32)
          add("文字サイズが " + Number(size.toFixed(1)) + " px です", size);
        if (formulaError(t, deck.macros))
          add("数式の LaTeX を確認してください");
      }
      const node = pages[page]?.children[index];
      if (
        node &&
        (text || t.kind === "math" || t.kind === "table") &&
        (node.scrollHeight > node.clientHeight + 2 ||
          node.scrollWidth > node.clientWidth + 2)
      )
        add("内容が枠に収まりません");
      if (t.kind === "chart" && mode(t) !== "pie") {
        if (
          mode(t) !== "heatmap" &&
          (!t.xAxis?.title?.trim() || !t.yAxis?.title?.trim())
        )
          add("グラフの軸タイトルが未入力です");
        const dataSelector = mode(t) === "scatter" ? ".chart circle" : ".chart";
        if (!node?.querySelector(dataSelector))
          add("グラフに表示できる値がありません");
      }
    });
  });
  if (!visible.size)
    issues.push({ page: 0, message: "発表できるスライドがありません" });
  return issues;
}

export function Preflight({
  deck,
  go,
  close,
}: {
  deck: Deck;
  go: (issue: Issue) => void;
  close: () => void;
}) {
  const [results, setResults] = useState<Issue[]>();
  const [min, setMin] = useState(20);
  const [notes, setNotes] = useState(false);
  useEffect(() => {
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled) setResults(inspect(deck));
    });
    return () => {
      cancelled = true;
    };
  }, [deck]);
  const issues = results?.filter(
    (issue) =>
      (notes || !issue.notes) &&
      (issue.minimum === undefined || issue.minimum < min),
  );
  const count = deck.slides.filter((s) => !s.skip).length;
  return (
    <div className="overlay">
      <section
        className="researchDialog"
        role="dialog"
        aria-modal="true"
        aria-label="発表前チェック"
      >
        <h3>
          <ListChecks />
          発表前チェック <small>発表対象 {count} 枚</small>
          <b />
          <button autoFocus title="閉じる" onClick={close}>
            <X />
          </button>
        </h3>
        <div className="researchActions">
          <label>
            文字サイズ{" "}
            <select value={min} onChange={(ev) => setMin(+ev.target.value)}>
              {[0, 16, 18, 20, 24, 28, 32].map((v) => (
                <option key={v} value={v}>
                  {v ? v + " px 未満" : "チェックしない"}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={notes}
              onChange={(ev) => setNotes(ev.target.checked)}
            />
            ノートの未入力
          </label>
          <b />
          <strong role="status">
            {issues ? issues.length + " 件" : "確認中…"}
          </strong>
        </div>
        <div className="researchList">
          <DoiCheck deck={deck} go={(page) => go({ page, message: "" })} />
          {!issues?.length && results && (
            <div className="researchEmpty">
              <CheckCircle2 />{" "}
              スライドのチェック項目に問題は見つかりませんでした。
            </div>
          )}
          {issues?.map((issue, i) => {
            const { target: t, page } = issue;
            const label =
              t && (hasText(t) || t.kind === "math") && t.value.trim();
            return (
              <button key={i} className="issueRow" onClick={() => go(issue)}>
                <span>{page + 1}</span>
                <div>
                  <strong>{issue.message}</strong>
                  <small>
                    {slideHeading(deck.slides[page])}
                    {issue.masterId && " / マスター"}
                    {label &&
                      label !== slideHeading(deck.slides[page]) &&
                      " · " + label.slice(0, 64)}
                  </small>
                </div>
                <ChevronRight />
              </button>
            );
          })}
        </div>
        <small>
          文字・数式、枠からのはみ出し、グラフの軸、資料内リンクを確認します。項目を選ぶと編集箇所に移動します。
        </small>
      </section>
    </div>
  );
}
