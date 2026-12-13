import { compose, subset } from "./masters";
import { useRef, useState, useLayoutEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Trash2,
  Undo2,
  Redo2,
  ListChecks,
} from "lucide-react";
import { type Deck, type Slide, uid } from "./model";
import { cloneSet } from "./geometry";
import { Render } from "./Visual";
import { download, pack } from "./files";
import "./sorter.css";
type Props = {
  deck: Deck;
  page: number;
  change: (slides: Slide[], index: number) => void;
  close: (index: number) => void;
  undo?: () => void;
  redo?: () => void;
};
export function Sorter({ deck, page, change, close, undo, redo }: Props) {
  const { slides, width } = deck;
  const [selection, set] = useState([slides[page].id]);
  const anchor = useRef(slides[page].id);
  const [edge, mark] = useState(-1);
  const dragging = useRef(false);
  const ids = new Set(selection);
  if (!slides.some((s) => ids.has(s.id))) ids.add(slides[page].id);
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = grid.current?.querySelector<HTMLButtonElement>(
      ".sortPage[aria-pressed=true]",
    );
    // Keep keyboard focus on the active command for repeated moves.
    const command = document.activeElement;
    if (
      !grid.current?.parentElement?.contains(command) ||
      command?.matches(":disabled")
    ) {
      node?.focus({ preventScroll: true });
    }
    node?.scrollIntoView({ block: "nearest" });
  }, [slides]);
  const selected = slides.filter((s) => ids.has(s.id));
  const rest = slides.filter((s) => !ids.has(s.id));
  const first = slides.indexOf(selected[0]),
    last = slides.indexOf(selected[selected.length - 1]);
  function pick(i: number, range: boolean, multi: boolean) {
    const id = slides[i].id,
      from = slides.findIndex((s) => s.id === anchor.current);
    if (range && from >= 0) {
      set(
        slides.slice(Math.min(from, i), Math.max(from, i) + 1).map((s) => s.id),
      );
      return;
    }
    anchor.current = id;
    if (!multi) set([id]);
    else if (!ids.has(id)) set([...selected.map((s) => s.id), id]);
    else if (selected.length > 1)
      set(selected.filter((s) => s.id !== id).map((s) => s.id));
  }
  function place(at: number, copy = false) {
    const list = copy ? slides.slice() : rest.slice();
    let group = selected;
    if (copy) {
      const pages = new Map(selected.map((s) => [s.id, uid()]));
      const targets = new Map(
        selected.flatMap((s) => s.items.map((t) => [t.id, uid()] as const)),
      );
      group = selected.map((s) => ({
        ...s,
        id: pages.get(s.id)!,
        questions: s.questions?.map((q) => ({
          ...q,
          appendix: q.appendix
            ? (pages.get(q.appendix) ?? q.appendix)
            : undefined,
        })),
        items: cloneSet(s.items, targets),
      }));
    }
    list.splice(at, 0, ...group);
    if (list.length === slides.length && list.every((s, i) => s === slides[i]))
      return;
    anchor.current = group[0].id;
    set(group.map((s) => s.id));
    change(list, at);
  }
  function remove() {
    if (!rest.length) return;
    const i = Math.min(first, rest.length - 1);
    set([(anchor.current = rest[i].id)]);
    change(rest, i);
  }
  const all = () => set(slides.map((s) => s.id));
  const duplicate = () => place(last + 1, true);
  return (
    <div className="overlay">
      <section
        className="libraryDialog sorter"
        role="dialog"
        aria-label="スライド一覧"
        onKeyDown={(ev) => {
          if (ev.target instanceof HTMLSelectElement) return;
          const cmd = ev.ctrlKey || ev.metaKey,
            k = ev.key.toLowerCase();
          if (cmd && k === "a") all();
          else if (cmd && k === "d") duplicate();
          else if (cmd && k === "z") (ev.shiftKey ? redo : undo)?.();
          else if (cmd && k === "y") redo?.();
          else if (k === "delete" || k === "backspace") remove();
          else return;
          ev.preventDefault();
        }}
      >
        <div className="libraryHeader">
          <h3>スライド一覧</h3>
          <small aria-live="polite">
            {selected.length} / {slides.length}
          </small>
          <b />
          <button title="元に戻す" disabled={!undo} onClick={undo}>
            <Undo2 />
          </button>
          <button title="やり直す" disabled={!redo} onClick={redo}>
            <Redo2 />
          </button>
          <button className="primary" onClick={() => close(first)}>
            完了
          </button>
        </div>
        <div ref={grid} className="sortGrid">
          {slides.map((s, i) => (
            <div
              className={
                "sortTile " +
                (edge === i
                  ? "before"
                  : edge === i + 1 && i === slides.length - 1
                    ? "after"
                    : "")
              }
              key={s.id}
            >
              <button
                className="sortPage"
                title={"スライド " + (i + 1)}
                aria-pressed={ids.has(s.id)}
                draggable
                onClick={(ev) => pick(i, ev.shiftKey, ev.ctrlKey || ev.metaKey)}
                onDoubleClick={() => close(i)}
                onDragStart={(ev) => {
                  ev.dataTransfer.setData("text/plain", String(i + 1));
                  dragging.current = true;
                  if (!ids.has(s.id)) pick(i, false, false);
                }}
                onDragOver={(ev) => {
                  if (!dragging.current) return;
                  ev.preventDefault();
                  const rect = ev.currentTarget.getBoundingClientRect();
                  mark(i + Number(ev.clientX > rect.left + rect.width / 2));
                }}
                onDragEnd={() => {
                  dragging.current = false;
                  mark(-1);
                }}
                onDrop={(ev) => {
                  ev.preventDefault();
                  if (dragging.current && edge >= 0)
                    place(
                      slides.slice(0, edge).filter((s) => !ids.has(s.id))
                        .length,
                    );
                  mark(-1);
                  dragging.current = false;
                }}
              >
                <div
                  className="mini"
                  style={{ aspectRatio: width + "/720", background: s.bg }}
                >
                  <div
                    className="paper"
                    style={{
                      width,
                      transform: "scale(calc(100cqw / " + width + "px))",
                    }}
                  >
                    <Render s={compose(deck, i)} />
                  </div>
                </div>
                <span>{i + 1}</span>
              </button>
              <button
                title={i + 1 + " 枚目を選択"}
                className="sortCheck"
                aria-pressed={ids.has(s.id)}
                onClick={(ev) => pick(i, ev.shiftKey, true)}
              >
                {ids.has(s.id) && <Check size={14} />}
              </button>
            </div>
          ))}
        </div>
        {!!deck.masters?.length && (
          <div className="sortMasters">
            <label>
              マスター
              <select
                aria-label="選択したスライドのマスター"
                value={
                  selected.every((v) => v.masterId === selected[0].masterId)
                    ? (selected[0].masterId ?? "")
                    : "mixed"
                }
                onChange={(ev) =>
                  change(
                    slides.map((v) =>
                      ids.has(v.id)
                        ? { ...v, masterId: ev.target.value || undefined }
                        : v,
                    ),
                    first,
                  )
                }
              >
                <option value="mixed" disabled>
                  複数のマスター
                </option>
                <option value="">なし</option>
                {deck.masters.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name || "名称未設定"}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        <div className="sortActions">
          <button title="すべて選択" onClick={all}>
            <ListChecks />
          </button>
          <button
            title="前に移動"
            disabled={!first}
            onClick={() => place(first - 1)}
          >
            <ArrowLeft />
          </button>
          <button
            title="後ろに移動"
            disabled={last === slides.length - 1}
            onClick={() => place(last + 2 - selected.length)}
          >
            <ArrowRight />
          </button>
          <button title="選択したスライドを複製" onClick={duplicate}>
            <Copy />
          </button>
          <button
            title="選択したスライドを削除"
            disabled={!rest.length}
            onClick={remove}
          >
            <Trash2 />
          </button>
          <b />
          <button
            title="選択したスライドを保存"
            onClick={() =>
              download(
                pack(subset(deck, selected)),
                deck.title + "-抜粋.lamina",
              )
            }
          >
            <Download />
            <span>.lamina</span>
          </button>
        </div>
      </section>
    </div>
  );
}
