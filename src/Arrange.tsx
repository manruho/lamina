import { hasText } from "./diagram";
import {
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  AlignHorizontalSpaceAround,
  AlignVerticalSpaceAround,
  Group,
  Ungroup,
  Trash2,
  Copy,
  Lock,
  Layers,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  LockOpen,
} from "lucide-react";
import { type Item } from "./model";
import { locked } from "./geometry";
const names = [
  "左揃え",
  "左右中央揃え",
  "右揃え",
  "上揃え",
  "上下中央揃え",
  "下揃え",
  "横に均等配置",
  "縦に均等配置",
];
export function Align({
  items,
  run,
}: {
  items: Item[];
  run: (i: number) => void;
}) {
  const count = new Set(items.map((t) => t.group || t.id)).size;
  return (
    <div className="alignBar">
      {[
        AlignStartVertical,
        AlignCenterVertical,
        AlignEndVertical,
        AlignStartHorizontal,
        AlignCenterHorizontal,
        AlignEndHorizontal,
        AlignHorizontalSpaceAround,
        AlignVerticalSpaceAround,
      ].map((Icon, i) => (
        <button
          title={names[i]}
          key={i}
          disabled={i > 5 && count < 3}
          onClick={() => run(i)}
        >
          <Icon />
        </button>
      ))}
    </div>
  );
}
export function SelectionBar({
  items,
  group,
  copy,
  remove,
  lock,
  layer,
}: {
  items: Item[];
  group: () => void;
  copy: () => void;
  remove: () => void;
  lock: () => void;
  layer: (i: number) => void;
}) {
  const grouped = items.every((t) => t.group && t.group === items[0].group);
  return (
    <div className="selectionBar" onPointerDown={(ev) => ev.stopPropagation()}>
      {items.length > 1 && (
        <button title={grouped ? "グループ解除" : "グループ化"} onClick={group}>
          {grouped ? <Ungroup /> : <Group />}
        </button>
      )}
      <button title="前へ" onClick={() => layer(1)}>
        <ArrowUp />
      </button>
      <button title="後ろへ" onClick={() => layer(-1)}>
        <ArrowDown />
      </button>
      <button title="ロック" onClick={lock}>
        <Lock />
      </button>
      <i />
      <button title="複製" onClick={copy}>
        <Copy />
      </button>
      <button title="削除" onClick={remove}>
        <Trash2 />
      </button>
    </div>
  );
}
export const namesByKind = {
  text: "テキスト",
  rect: "四角形",
  ellipse: "楕円",
  math: "数式",
  image: "画像",
  chart: "グラフ",
  line: "直線",
  arrow: "矢印",
  table: "表",
  video: "動画",
  simulation: "シミュレーション",
  audio: "音声",
  wave: "波形",
};
export function LayersPanel({
  items,
  ids,
  pick,
  update,
}: {
  items: Item[];
  ids: string[];
  pick: (id: string, shift: boolean) => void;
  update: (items: Item[]) => void;
}) {
  function patch(t: Item, value: Partial<Item>) {
    update(
      items.map((a) =>
        a === t || (t.group && a.group === t.group) ? { ...a, ...value } : a,
      ),
    );
  }
  return (
    <article className="layers">
      <h4>
        <Layers />
        レイヤー
      </h4>
      {[...items].reverse().map((t) => (
        <div
          className={"row " + (ids.includes(t.id) ? "marked" : "")}
          key={t.id}
        >
          <button
            disabled={locked(t) || t.hidden}
            onClick={(ev) => pick(t.id, ev.shiftKey)}
          >
            <span style={{ background: t.color }} />
            {t.group && <Group />}
            <strong>
              {(hasText(t) || t.kind === "math") && t.value
                ? t.value
                : namesByKind[t.kind]}
            </strong>
          </button>
          <button
            title={t.hidden ? "表示" : "非表示"}
            onClick={() => patch(t, { hidden: !t.hidden })}
          >
            {t.hidden ? <EyeOff /> : <Eye />}
          </button>
          <button
            title={locked(t) ? "ロック解除" : "ロック"}
            onClick={() => patch(t, { locked: !locked(t) })}
          >
            {locked(t) ? <Lock /> : <LockOpen />}
          </button>
        </div>
      ))}
    </article>
  );
}
