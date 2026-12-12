import { useState } from "react";
import {
  Check,
  Copy,
  Pencil,
  Trash2,
  X,
  Plus,
  Ban,
  PanelsTopLeft,
} from "lucide-react";
import { type Slide, type Deck, slide, item, uid } from "./model";
import { cloneSet } from "./geometry";
import { field } from "./masters";
import { Render } from "./Visual";
import { palettes } from "./Gallery";
import "./masters.css";

export function masterFields(d: Deck) {
  const w = d.width,
    c = palettes[d.palette ?? 0][0];
  return [
    item("text", 52, 664, w - 250, 40, "{{title}}", 19, "#536581"),
    {
      ...item(
        "text",
        w - 180,
        664,
        128,
        40,
        "{{page}} / {{pages}}",
        19,
        c,
        true,
      ),
      align: "right" as const,
    },
    item("rect", 52, 647, w - 104, 2, "", 20, c),
  ];
}
function presets(d: Deck) {
  const [title, page, line] = masterFields(d),
    c = palettes[d.palette ?? 0][0];
  return [
    { ...slide([title, page, line]), name: "フッター" },
    {
      ...slide([
        item("rect", 0, 646, d.width, 74, "", 20, c),
        { ...title, color: "#ffffff", y: 670 },
        { ...page, color: "#ffffff", y: 670 },
      ]),
      name: "帯",
    },
    {
      ...slide([item("rect", 0, 0, 13, 720, "", 20, c), page]),
      name: "サイドライン",
    },
    { ...slide([page]), name: "ページ番号" },
    { ...slide(), name: "白紙" },
  ];
}
type Props = {
  d: Deck;
  n: number;
  close: () => void;
  apply: (d: Deck, edit?: string) => void;
};
export function Masters({ d, n, close, apply }: Props) {
  const list = d.masters ?? [];
  const [templates] = useState(() => presets(d));
  const [id, choose] = useState(
    d.slides[n].masterId ?? (list.length ? "" : templates[0].id),
  );
  const [scope, set] = useState(list.length ? "this" : "all");
  const selected = [...list, ...templates].find((s) => s.id === id);
  const fresh = !!selected && !list.includes(selected);
  function assignMaster(edit = false) {
    const masters = fresh ? [...list, selected!] : list;
    const slides = d.slides.map((s, i) =>
      scope === "this" && i !== n
        ? s
        : { ...s, masterId: scope === "body" && !i ? undefined : selected?.id },
    );
    apply(
      {
        ...d,
        masters,
        slides,
        defaultMaster: scope === "this" ? d.defaultMaster : selected?.id,
      },
      edit ? selected?.id : undefined,
    );
  }
  function tile(s: Slide) {
    return (
      <button
        key={s.id}
        className="masterTile"
        onClick={() => choose(s.id)}
        aria-pressed={s.id === id}
        title={s.name}
      >
        <div className="mini" style={{ aspectRatio: d.width + "/720" }}>
          <div
            className="paper"
            style={{
              width: d.width,
              transform: "scale(calc(100cqw / " + d.width + "px))",
            }}
          >
            <Render s={{ ...s, items: s.items.map((t) => field(t, d, n)) }} />
            {s.items.length > 0 && (
              <div className="masterSample">
                <div />
                <div />
                <div />
                <div />
              </div>
            )}
          </div>
        </div>
        <div className="row">
          {s.name || "名称未設定"}
          {list.includes(s) && (
            <small>
              {d.slides.filter((v) => v.masterId === s.id).length} 枚
            </small>
          )}
          <b />
          {s.id === id && <Check size={16} />}
        </div>
      </button>
    );
  }
  return (
    <div className="overlay" onClick={close}>
      <section
        className="masters"
        role="dialog"
        aria-label="スライドマスター"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="libraryHeader">
          <PanelsTopLeft />
          <h3>スライドマスター</h3>
          <b />
          <button onClick={close} title="閉じる">
            <X />
          </button>
        </div>
        <div className="masterScroll">
          {list.length > 0 && (
            <>
              <div className="masterGroup">この資料</div>
              <div className="masterGrid">{list.map(tile)}</div>
            </>
          )}
          <div className="masterGroup">
            <Plus size={16} />
            新規マスター
          </div>
          <div className="masterGrid">
            {templates.map(tile)}
            <button
              className="masterTile"
              aria-pressed={!id}
              onClick={() => choose("")}
            >
              <div
                className="mini noMaster"
                style={{ aspectRatio: d.width + "/720" }}
              >
                <Ban />
              </div>
              <div className="row">なし</div>
            </button>
          </div>
        </div>
        <div className="masterBar">
          <select
            aria-label="適用先"
            value={scope}
            onChange={(ev) => set(ev.target.value)}
          >
            <option value="all">すべて</option>
            <option disabled={d.slides.length < 2} value="body">
              表紙以外
            </option>
            <option value="this">このページ</option>
          </select>
          <b />
          {selected && !fresh && (
            <>
              <button
                title="マスターを削除"
                onClick={() =>
                  apply({
                    ...d,
                    defaultMaster:
                      d.defaultMaster === id ? undefined : d.defaultMaster,
                    masters: list.filter((m) => m.id !== id),
                    slides: d.slides.map((s) =>
                      s.masterId === id ? { ...s, masterId: undefined } : s,
                    ),
                  })
                }
              >
                <Trash2 />
              </button>
              <button
                title="マスターを複製"
                onClick={() => {
                  const m = {
                    ...selected,
                    id: uid(),
                    name: selected.name + " コピー",
                    items: cloneSet(selected.items),
                  };
                  apply(
                    {
                      ...d,
                      masters: [...list, m],
                      slides: d.slides.map((s, i) =>
                        i === n ? { ...s, masterId: m.id } : s,
                      ),
                    },
                    m.id,
                  );
                }}
              >
                <Copy />
              </button>
            </>
          )}
          {selected && (
            <button
              title="マスターを編集"
              onClick={() => (fresh ? assignMaster(true) : apply(d, id))}
            >
              <Pencil />
              <span>{fresh ? "作成して編集" : "編集"}</span>
            </button>
          )}
          <button className="primary" onClick={() => assignMaster()}>
            適用
          </button>
        </div>
      </section>
    </div>
  );
}
