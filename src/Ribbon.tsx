import { SwitchType } from "./Data";
import { type ReactNode, useState } from "react";
import { type Command } from "./Commands";
import {
  type Deck,
  type Slide,
  type Item,
  type Kind,
  slide,
  layout,
} from "./model";
import { type Preset, shapes } from "./shapes";
import { palettes, themed } from "./Gallery";
import { fonts } from "./formatting";
import { effects } from "./motion";
import {
  Bold,
  Italic,
  Underline,
  Minus,
  Plus,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  IndentDecrease,
  IndentIncrease,
  RemoveFormatting,
  PaintBucket,
  Baseline,
  ChevronDown,
  ChevronUp,
  MoveRight,
  ArrowUpFromLine,
  PanelLeft,
  PanelTop,
  PanelsTopLeft,
  FlipVertical,
  FlipHorizontal,
  CornerDownRight,
  MoveDown,
  ZoomIn,
  Blend,
  Wind,
  Shapes,
  Brush,
  TextCursorInput,
  PenLine,
  Table2,
  type LucideIcon,
} from "lucide-react";
type Props = {
  d: Deck;
  s: Slide;
  target?: Item;
  multiple: boolean;
  current: Item;
  commands: Record<string, Command>;
  children: ReactNode;
  change: (a: Partial<Item>) => void;
  slideChange: (a: Partial<Slide>, all?: boolean) => void;
  add: (s: Slide) => void;
  theme: (i: number) => void;
  insert: (k: Kind, v?: string, preset?: Preset) => void;
  list: (k: string) => void;
  file: ReactNode;
  tab: string;
  setTab: (name: string) => void;
};
function Group({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="rGroup">
      <div className="rContent">{children}</div>
      <small>{name}</small>
    </div>
  );
}
function Tool({ c, mode = "" }: { c: Command; mode?: string }) {
  return (
    <button
      type="button"
      className={mode + (c.active ? " active" : "")}
      title={c.label + (c.key ? "  " + c.key : "")}
      aria-label={c.label}
      disabled={c.disabled}
      onClick={c.run}
    >
      <c.icon />
      {mode && <span>{c.label}</span>}
    </button>
  );
}
function Color({
  value,
  title,
  icon: Icon,
  apply,
}: {
  value: string;
  title: string;
  icon: LucideIcon;
  apply: (color: string) => void;
}) {
  return (
    <label className="quickColor" title={title}>
      <Icon />
      <div style={{ background: value }} />
      <input
        type="color"
        aria-label={title}
        value={value}
        onChange={(ev) => apply(ev.target.value)}
      />
    </label>
  );
}
function TablePicker({ insert }: { insert: Props["insert"] }) {
  const [w, size] = useState([3, 3]);
  return (
    <div className="tablePicker" aria-label="表の大きさ">
      {Array.from({ length: 40 }, (_, i) => {
        const x = (i % 8) + 1,
          y = Math.floor(i / 8) + 1;
        return (
          <button
            title={y + "行 × " + x + "列の表"}
            key={i}
            className={x <= w[0] && y <= w[1] ? "lit" : ""}
            onMouseEnter={() => size([x, y])}
            onClick={() =>
              insert(
                "table",
                Array.from({ length: y }, (_, j) =>
                  Array.from({ length: x }, (_, k) =>
                    j ? '""' : "列 " + (k + 1),
                  ).join(","),
                ).join("\n"),
              )
            }
          />
        );
      })}
    </div>
  );
}
export function Ribbon({
  d,
  s,
  target: t,
  multiple,
  current: f,
  commands: c,
  change,
  slideChange,
  children,
  add,
  theme,
  insert,
  list,
  file,
  tab,
  setTab,
}: Props) {
  const [compact, collapse] = useState(false);
  const tabs = [
    "ホーム",
    "挿入",
    "デザイン",
    "画面切り替え",
    "アニメーション",
    "スライドショー",
    "表示",
  ];
  if (t)
    tabs.push(
      t.kind === "image"
        ? "図の形式"
        : t.kind === "chart" || t.kind === "table"
          ? "データ"
          : "書式",
    );
  const active = tabs.includes(tab) ? tab : tabs[0];
  const buttons = (names: string, mode = "") =>
    names.split(" ").map((name) => <Tool key={name} c={c[name]} mode={mode} />);
  const large = (names: string) => buttons(names, "rBig");
  const pair = (names: string) => (
    <div className="rPair">{buttons(names, "rLine")}</div>
  );
  const graphic = t && !["text", "math"].includes(t.kind);
  const font = (
    <Group name="フォント">
      <div className="rStack rFont">
        <div className="rLineRow">
          <select
            aria-label="フォント"
            value={f.font}
            onChange={(ev) => change({ font: ev.target.value })}
          >
            {Object.entries(fonts).map(([key, v]) => (
              <option style={{ fontFamily: key }} key={key} value={key}>
                {v}
              </option>
            ))}
          </select>
          <input
            className="rSize"
            type="number"
            aria-label="フォントサイズ"
            min={1}
            max={5000}
            key={t?.id ?? "next"}
            defaultValue={+f.size.toFixed(1)}
            ref={(el) => {
              if (el && el !== document.activeElement)
                el.value = String(+f.size.toFixed(1));
            }}
            onKeyDown={(ev) => {
              if (ev.key === "Enter") ev.currentTarget.blur();
            }}
            onBlur={(ev) =>
              (ev.currentTarget.value = String(+f.size.toFixed(1)))
            }
            onChange={(ev) => {
              const size = ev.target.valueAsNumber;
              if (size >= 1 && size <= 5000) change({ size });
            }}
          />
          <button
            title="サイズを小さく"
            onClick={() => change({ size: Math.max(1, f.size - 2) })}
          >
            <Minus />
          </button>
          <button
            title="サイズを大きく"
            onClick={() => change({ size: Math.min(5000, f.size + 2) })}
          >
            <Plus />
          </button>
        </div>
        <div className="rLineRow">
          {(
            [
              ["bold", Bold, "太字"],
              ["italic", Italic, "斜体"],
              ["underline", Underline, "下線"],
            ] as const
          ).map(([k, Icon, label]) => (
            <button
              key={k}
              title={label + " (Ctrl+" + k[0].toUpperCase() + ")"}
              aria-pressed={!!f[k]}
              className={f[k] ? "active" : ""}
              onClick={() => change({ [k]: !f[k] })}
            >
              <Icon />
            </button>
          ))}
          <i />
          <Color
            value={f.color}
            title="文字色"
            icon={Baseline}
            apply={(color) => change({ color })}
          />
          <button
            title="書式をクリア"
            onClick={() =>
              change({
                font: "sans-serif",
                size: 36,
                bold: false,
                italic: false,
                underline: false,
                color: "#102142",
                lineHeight: 1.4,
                runs: undefined,
              })
            }
          >
            <RemoveFormatting />
          </button>
        </div>
      </div>
    </Group>
  );
  const paragraph = (
    <Group name="段落">
      <div className="rStack">
        <div className="rLineRow">
          {(
            [
              ["bullet", List, "箇条書き"],
              ["numbers", ListOrdered, "段落番号"],
              ["outdent", IndentDecrease, "インデントを減らす"],
              ["indent", IndentIncrease, "インデントを増やす"],
            ] as const
          ).map(([k, Icon, title]) => (
            <button
              key={k}
              title={title}
              disabled={!t || t.kind !== "text"}
              onClick={() => list(k)}
            >
              <Icon />
            </button>
          ))}
        </div>
        <div className="rLineRow">
          {(
            [
              ["left", AlignLeft, "左寄せ"],
              ["center", AlignCenter, "中央寄せ"],
              ["right", AlignRight, "右寄せ"],
            ] as const
          ).map(([k, Icon, title]) => (
            <button
              key={k}
              title={title}
              className={f.align === k ? "active" : ""}
              onClick={() => change({ align: k })}
            >
              <Icon />
            </button>
          ))}
          <select
            className="rSpacing"
            aria-label="行間"
            title="行間"
            value={f.lineHeight ?? 1.4}
            onChange={(ev) => change({ lineHeight: +ev.target.value })}
          >
            {[
              ...new Set([
                1,
                1.15,
                1.2,
                1.4,
                1.5,
                1.75,
                2,
                2.5,
                3,
                f.lineHeight ?? 1.4,
              ]),
            ].map((v) => (
              <option key={v} value={v}>
                {+v.toFixed(2)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </Group>
  );
  const arrange = (
    <Group name="配置">
      <div className="rStack">
        <div className="rLineRow">{buttons("align0 align1 align2 align6")}</div>
        <div className="rLineRow">{buttons("align3 align4 align5 align7")}</div>
      </div>
    </Group>
  );
  const shapeStyle = multiple ? (
    <Group name="サイズ">
      {pair("width height")}
      {pair("equal rotate")}
    </Group>
  ) : t?.kind === "image" ? (
    <Group name="画像">
      {large("crop")}
      {pair("flipX flipY")}
    </Group>
  ) : t && (t.kind === "chart" || t.kind === "table") ? (
    <Group name="データ">
      <div className="rStack">
        <SwitchType e={t} set={change} />
        {buttons("data", "rLine")}
      </div>
    </Group>
  ) : (
    <Group name="スタイル">
      <div className="rStack">
        <div className="rLineRow">
          <Color
            value={f.color}
            title="塗りつぶし"
            icon={PaintBucket}
            apply={(color) => change({ color, noFill: false })}
          />
          <Color
            value={f.borderColor ?? f.color}
            title="枠線の色"
            icon={PenLine}
            apply={(borderColor) =>
              change({ borderColor, stroke: f.stroke || 2 })
            }
          />
          <select
            aria-label="枠線の太さ"
            value={f.stroke ?? 0}
            onChange={(ev) => change({ stroke: +ev.target.value })}
          >
            {[0, 1, 2, 3, 4, 6, 8, 12, 16].map((v) => (
              <option key={v} value={v}>
                {v} px
              </option>
            ))}
          </select>
        </div>
        <div className="rLineRow swatchLine">
          {[
            "#102142",
            "#265dea",
            "#0d967c",
            "#e57b31",
            "#bc4263",
            "#7649d6",
            "#ffffff",
          ].map((color) => (
            <button
              key={color}
              title={"色 " + color}
              style={{ background: color }}
              onClick={() => change({ color, noFill: false })}
            />
          ))}
        </div>
      </div>
    </Group>
  );
  const views = (
    <Group name="編集">
      {pair("find replace")}
      {pair("layers props")}
    </Group>
  );
  const layouts = (
    <Group name="レイアウトを追加">
      <div className="layoutStrip">
        {["白紙", "表紙", "本文", "2列", "見出し", "セクション"].map((v, i) => (
          <button
            title={v + "レイアウトを追加"}
            key={i}
            onClick={() =>
              add(themed(slide(layout(i, d.width)), palettes[d.palette ?? 0]))
            }
          >
            <div className={"layout l" + i}>
              <div />
              <span />
              <span />
            </div>
            {v}
          </button>
        ))}
      </div>
    </Group>
  );
  const effectsIcons = [
    Blend,
    MoveRight,
    ZoomIn,
    PanelLeft,
    ArrowUpFromLine,
    MoveDown,
  ];
  return (
    <div className={"workbench " + (compact ? "folded" : "")}>
      <div className="rTop">
        {file}
        <div className="rTabs" role="tablist">
          {tabs.map((v, i) => (
            <button
              key={v}
              role="tab"
              aria-selected={active === v}
              className={i === 7 ? "contextTab" : ""}
              onClick={() => {
                setTab(v);
                collapse(false);
              }}
              onDoubleClick={() => collapse(!compact)}
            >
              {v}
            </button>
          ))}
        </div>
        <b />
        {buttons("commands", "rLine")}
        <button
          title={compact ? "リボンを展開" : "リボンを折りたたむ"}
          onClick={() => collapse(!compact)}
        >
          {compact ? <ChevronDown /> : <ChevronUp />}
        </button>
      </div>
      <div
        className="rBand"
        onMouseDown={(ev) => {
          if ((ev.target as Element).closest("button")) ev.preventDefault();
        }}
      >
        {active === "ホーム" ? (
          <>
            <Group name="クリップボード">
              {large("paste")}
              <div className="rStack">
                <div className="rLineRow">{buttons("cut copy")}</div>
                {buttons("paint", "rLine")}
              </div>
            </Group>
            <Group name="スライド">
              {large("newSlide")}
              {pair("duplicateSlide sorter")}
            </Group>
            {graphic ? (
              <>
                {" "}
                {shapeStyle}
                {arrange}
                <Group name="オブジェクト">
                  {pair("front back")}
                  {pair("group lock")}
                </Group>
              </>
            ) : (
              <>
                {font}
                {paragraph}
              </>
            )}
            <Group name="挿入">{children}</Group>
            <div className="rOptional">{views}</div>
          </>
        ) : active === "挿入" ? (
          <>
            <Group name="ページ">{large("newSlide templates")}</Group>
            <Group name="表">
              <TablePicker insert={insert} />
              {large("table chart")}
            </Group>
            <Group name="図版">
              {large("image")}
              <div className="shapeStrip">
                {(Object.keys(shapes) as Preset[]).map((k) => (
                  <button
                    key={k}
                    title={shapes[k][0]}
                    onClick={() => insert("rect", "", k)}
                  >
                    <svg viewBox="0 0 100 100">
                      <polygon points={shapes[k][1]} />
                    </svg>
                  </button>
                ))}
              </div>
            </Group>
            <Group name="テキスト">
              {large("text math")} {pair("link stamp")}
            </Group>
            <Group name="数式">
              {pair("fraction integral")}
              {pair("matrix sum")}
            </Group>
          </>
        ) : active === "デザイン" ? (
          <>
            <Group name="テーマ">
              {large("templates master")}
              {palettes.map((colors, i) => (
                <button
                  key={i}
                  title={"配色 " + (i + 1)}
                  className={
                    "rTheme " + (i === (d.palette ?? 0) ? "picked" : "")
                  }
                  style={{
                    background: colors[2],
                    color: colors[1],
                    borderBottomColor: colors[0],
                  }}
                  onClick={() => theme(i)}
                >
                  Aa
                </button>
              ))}
            </Group>
            {layouts}
            <Group name="背景">
              <Color
                title="スライドの背景"
                value={s.bg}
                icon={PaintBucket}
                apply={(bg) => slideChange({ bg })}
              />
              {pair("background size")}
            </Group>
          </>
        ) : active === "画面切り替え" ? (
          <>
            <Group name="切り替え効果">
              {[
                "なし",
                "フェード",
                "スライド",
                "ワイプ",
                "ズーム",
                "浮き上がる",
                "落下",
              ].map((v, i) => {
                const Icon = [PanelTop, ...effectsIcons][i];
                return (
                  <button
                    className={
                      "rBig sampleFx " + (s.transition === v ? "active" : "")
                    }
                    key={v}
                    onClick={() => slideChange({ transition: v })}
                  >
                    <Icon />
                    {v}
                  </button>
                );
              })}
            </Group>
            <Group name="設定">{large("applyTransition play")}</Group>
          </>
        ) : active === "アニメーション" ? (
          <>
            <Group name="効果">
              {Object.entries(effects).map(([key, v], i) => {
                const Icon = effectsIcons[i];
                return (
                  <button
                    disabled={!t}
                    key={key}
                    className={
                      "rBig sampleFx " + (t?.animation === key ? "active" : "")
                    }
                    onClick={() => c["fx" + key].run()}
                  >
                    <Icon />
                    {v}
                  </button>
                );
              })}
            </Group>
            <Group name="再生">{large("timeline removeFx play")}</Group>
          </>
        ) : active === "スライドショー" ? (
          <>
            <Group name="スライドショーの開始">
              {large("start play desk")}
            </Group>
            <Group name="発表の準備">
              {large("notes skip sorter timeline")}
            </Group>
          </>
        ) : active === "表示" ? (
          <>
            <Group name="表示モード">{large("sorter master notes")}</Group>
            <Group name="表示">
              {pair("ruler grid")}
              {pair("guides thumbs")}
              {large("layers props")}
            </Group>
            <Group name="ズーム">{large("out fit in")}</Group>
            {views}
          </>
        ) : (
          <>
            {graphic ? shapeStyle : font}
            {graphic ? null : paragraph}
            <Group name="順序">
              {pair("front back")}
              {pair("top bottom")}
            </Group>
            {arrange}
            <Group name="サイズ">
              {pair("width height")}
              {pair("equal rotate")}
            </Group>
            <Group name="編集">
              {pair("group lock")}
              {large("timeline")}
              {pair("link duplicate")}
            </Group>
          </>
        )}
      </div>
    </div>
  );
}
