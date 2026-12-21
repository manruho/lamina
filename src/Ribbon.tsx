import { Flyout, Details, Palette, sizes } from "./RibbonMenus";
import { FontOptions } from "./FontOptions";
import { hasText, isNode, textColor } from "./diagram";
import {
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  ArrowLeftRight,
  ArrowRight,
  PanelTopOpen,
} from "lucide-react";
import { SwitchType } from "./Data";
import { type ReactNode, useState, useLayoutEffect, useRef } from "react";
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
import { palettes, themed, themeNames } from "./themes";
import { classic } from "./effects";
import {
  Strikethrough,
  Superscript,
  Subscript,
  Highlighter,
  Bold,
  Italic,
  Underline,
  Minus,
  AArrowUp,
  AArrowDown,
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
  ChevronLeft,
  ChevronRight,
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
  RotateCw,
  Circle,
  FlipHorizontal2,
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
  layoutMenu: ReactNode;
  tab: string;
  setTab: (name: string) => void;
};
function Group({
  name,
  children,
  details,
}: {
  name: string;
  children: ReactNode;
  details?: ReactNode;
}) {
  return (
    <div className="rGroup" role="group" aria-label={name + " グループ"}>
      <div className="rContent">{children}</div>
      <small>{name}</small>
      {details}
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
      {mode && (
        <span>
          {mode === "rBig" && c.label === "新しいスライド"
            ? "新しい\nスライド"
            : c.label}
        </span>
      )}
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
    <div className="colorSplit">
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
      <Palette title={title} apply={apply} value={value} />
    </div>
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
  layoutMenu,
  tab,
  setTab,
}: Props) {
  const [compact, collapse] = useState(false);
  const [full, setFull] = useState<boolean>();
  const [wide, setWide] = useState(() => window.innerWidth > 1000);
  useLayoutEffect(() => {
    const query = matchMedia("(min-width: 1001px)");
    const update = () => setWide(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useLayoutEffect(() => {
    const keyboard = (ev: KeyboardEvent) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === "F1") {
        ev.preventDefault();
        collapse((v) => !v);
      }
    };
    document.addEventListener("keydown", keyboard);
    return () => document.removeEventListener("keydown", keyboard);
  }, []);
  const tabs = [
    "ホーム",
    "挿入",
    "デザイン",
    "画面切り替え",
    "アニメーション",
    "スライドショー",
    "校閲",
    "表示",
    "研究",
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
  const expanded = full ?? wide;
  const shortcuts = active === "ホーム" && !t && !expanded;
  const band = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useLayoutEffect(() => {
    const el = band.current!;
    el.scrollLeft = 0;
    function measure() {
      const left = el.scrollLeft > 1;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      // Move focus before removing the arrow so Tab stays in the editor UI.
      const arrow = el.parentElement?.querySelector(".rScroll:focus");
      if (arrow && !(arrow.classList.contains("left") ? left : right)) {
        const buttons =
          el.querySelectorAll<HTMLButtonElement>("button:enabled");
        const index = arrow.classList.contains("left") ? 0 : buttons.length - 1;
        buttons[index]?.focus({ preventScroll: true });
      }
      setEdges((prev) =>
        prev.left === left && prev.right === right ? prev : { left, right },
      );
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const group of el.children) observer.observe(group);
    el.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [active, shortcuts, compact, t?.kind, multiple]);
  const buttons = (names: string, mode = "") =>
    names.split(" ").map((name) => <Tool key={name} c={c[name]} mode={mode} />);
  const large = (names: string) => buttons(names, "rBig");
  const pair = (names: string) => (
    <div className="rPair">{buttons(names, "rLine")}</div>
  );
  const graphic = t && !["text", "math"].includes(t.kind);
  const font = (
    <Group name="フォント" details={<Details f={f} change={change} />}>
      <div className="rStack rFont">
        <div className="rLineRow">
          <select
            aria-label="フォント"
            value={f.font}
            onChange={(ev) => change({ font: ev.target.value })}
          >
            <FontOptions />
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
          <Flyout
            title="文字サイズの一覧"
            mode="splitArrow"
            icon={<ChevronDown />}
          >
            <div className="sizeChoices">
              {sizes.map((size) => (
                <button
                  key={size}
                  aria-pressed={f.size === size}
                  onClick={() => change({ size })}
                >
                  {size}
                </button>
              ))}
            </div>
          </Flyout>
          <button
            title="サイズを大きく"
            onClick={() => change({ size: Math.min(5000, f.size + 2) })}
          >
            <AArrowUp />
          </button>
          <button
            title="サイズを小さく"
            onClick={() => change({ size: Math.max(1, f.size - 2) })}
          >
            <AArrowDown />
          </button>
          <Flyout
            title="文字の間隔"
            icon={<span className="spacingGlyph">AV</span>}
          >
            <strong>文字の間隔</strong>
            {["より狭く", "狭く", "標準", "広く", "より広く"].map(
              (label, i) => (
                <button
                  key={label}
                  className="spaceChoice"
                  style={{ letterSpacing: i - 2 }}
                  aria-pressed={(f.spacing ?? 0) === i - 2}
                  onClick={() => change({ spacing: i - 2 })}
                >
                  {label}
                </button>
              ),
            )}
          </Flyout>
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
          <button
            title="取り消し線"
            className={f.strike ? "active" : ""}
            onClick={() => change({ strike: !f.strike })}
          >
            <Strikethrough />
          </button>
          <button
            title="上付き文字"
            className={f.script === "super" ? "active" : ""}
            onClick={() =>
              change({ script: f.script === "super" ? "normal" : "super" })
            }
          >
            <Superscript />
          </button>
          <button
            title="下付き文字"
            className={f.script === "sub" ? "active" : ""}
            onClick={() =>
              change({ script: f.script === "sub" ? "normal" : "sub" })
            }
          >
            <Subscript />
          </button>
          <button
            title="蛍光ペン"
            className={f.highlight ? "active" : ""}
            onClick={() => change({ highlight: f.highlight ? "" : "#ffed84" })}
          >
            <Highlighter />
          </button>
          <Palette
            title="蛍光ペン"
            value={f.highlight || "#ffed84"}
            apply={(highlight) => change({ highlight })}
          />
          <i />
          <Color
            value={isNode(f) ? (f.labelColor ?? textColor(f)) : f.color}
            title="文字色"
            icon={Baseline}
            apply={(color) =>
              change(isNode(f) ? { labelColor: color } : { color })
            }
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
                strike: false,
                script: "normal",
                highlight: "",
                spacing: 0,
                ...(isNode(f)
                  ? { labelColor: undefined }
                  : { color: "#102142" }),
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
    <Group name="段落" details={<Details f={f} change={change} paragraph />}>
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
              disabled={!t || !hasText(t)}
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
  const labelControls =
    t && isNode(t) && !multiple ? (
      <Group name="図形内の文字">
        {large("label")}
        <div className="rStack">
          <div className="rLineRow">
            {(
              [
                ["top", "上揃え", AlignVerticalJustifyStart],
                ["middle", "上下中央揃え", AlignVerticalJustifyCenter],
                ["bottom", "下揃え", AlignVerticalJustifyEnd],
              ] as const
            ).map(([valign, title, Icon]) => (
              <button
                key={valign}
                className={(t.valign ?? "middle") === valign ? "active" : ""}
                title={title}
                onClick={() => change({ valign })}
              >
                <Icon />
              </button>
            ))}
          </div>
          <div className="rLineRow">{buttons("front back lock")}</div>
        </div>
      </Group>
    ) : null;
  const shapeStyle = multiple ? (
    <Group name="サイズ">
      {!c.connect.disabled && large("connect")}
      {pair("width height")}
      {pair("equal rotate")}
    </Group>
  ) : t && (t.kind === "line" || t.kind === "arrow") ? (
    <Group name="線と矢印">
      <div className="rStack">
        <div className="rLineRow">
          {(
            [
              ["線のみ", Minus],
              ["片方向", ArrowRight],
              ["双方向", ArrowLeftRight],
            ] as const
          ).map(([title, Icon], i) => (
            <button
              key={title}
              title={title}
              className={
                (t.kind === "line" ? 0 : t.both ? 2 : 1) === i ? "active" : ""
              }
              onClick={() =>
                change({ kind: i ? "arrow" : "line", both: i === 2 })
              }
            >
              <Icon />
            </button>
          ))}
          <Color
            value={t.color}
            title="線の色"
            icon={PenLine}
            apply={(color) => change({ color })}
          />
        </div>
        <div className="rLineRow">
          <select
            aria-label="線種"
            value={t.dashed ? "dash" : "solid"}
            onChange={(ev) => change({ dashed: ev.target.value === "dash" })}
          >
            <option value="solid">実線</option>
            <option value="dash">破線</option>
          </select>
          <select
            aria-label="線幅"
            value={t.stroke ?? 4}
            onChange={(ev) => change({ stroke: +ev.target.value })}
          >
            {[...new Set([1, 2, 3, 4, 6, 8, 12, 16, t.stroke ?? 4])].map(
              (v) => (
                <option value={v} key={v}>
                  {+v.toFixed(1)} px
                </option>
              ),
            )}
          </select>
        </div>
      </div>
      {pair("reverse detach")}
    </Group>
  ) : t?.kind === "simulation" ? (
    <Group name="シミュレーション">{large("editSimulation")}</Group>
  ) : t?.kind === "image" ? (
    <Group name="画像">
      {large("crop photoLab")}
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
    <Group name="図形のスタイル">
      {t && isNode(t) && (
        <div className="shapeQuickStyles">
          {[
            "#4472c4",
            "#ed7d31",
            "#70ad47",
            "#44546a",
            "#ffc000",
            "#5b9bd5",
          ].map((color, i) => (
            <button
              key={color}
              title={
                [
                  "ブルー",
                  "オレンジ",
                  "グリーン",
                  "スレート",
                  "ゴールド",
                  "水色",
                ][i] + "の図形スタイル"
              }
              onClick={() =>
                change({
                  color: i < 3 ? color : "#ffffff",
                  noFill: false,
                  fillOpacity: 1,
                  borderColor: color,
                  stroke: i < 3 ? 0 : 3,
                  labelColor: i < 3 ? "#ffffff" : color,
                  shadow: false,
                })
              }
            >
              <span
                style={{
                  background: i < 3 ? color : "#fff",
                  borderColor: color,
                  color: i < 3 ? "white" : color,
                }}
              >
                Abc
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="rStack">
        <button
          className="rLine"
          onClick={() => change({ noFill: !f.noFill })}
          aria-pressed={!!f.noFill}
        >
          <PaintBucket />
          塗りつぶしなし
        </button>
        <button
          className="rLine"
          onClick={() => change({ shadow: !f.shadow })}
          aria-pressed={!!f.shadow}
        >
          <PanelsTopLeft />影
        </button>
      </div>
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
    RotateCw,
    Circle,
    FlipHorizontal2,
  ];
  return (
    <div className={"workbench " + (compact ? "folded" : "")}>
      <div className="rTop">
        {file}
        <div className="rTabs" role="tablist">
          {tabs.map((v) => (
            <button
              key={v}
              role="tab"
              className={t && v === tabs.at(-1) ? "contextTab" : undefined}
              aria-selected={active === v}
              tabIndex={active === v ? 0 : -1}
              onKeyDown={(ev) => {
                const i = tabs.indexOf(v);
                const next =
                  ev.key === "ArrowRight"
                    ? (i + 1) % tabs.length
                    : ev.key === "ArrowLeft"
                      ? (i + tabs.length - 1) % tabs.length
                      : ev.key === "Home"
                        ? 0
                        : ev.key === "End"
                          ? tabs.length - 1
                          : -1;
                if (next < 0) return;
                ev.preventDefault();
                ev.stopPropagation();
                setTab(tabs[next]);
                collapse(false);
                ev.currentTarget.parentElement
                  ?.querySelectorAll("button")
                  [next]?.focus();
              }}
              onClick={() => {
                setTab(v);
                collapse(false);
              }}
              onDoubleClick={() => collapse(true)}
            >
              {v}
            </button>
          ))}
        </div>
        <b />
        {active !== "表示" && (
          <div className="panelTools">{buttons("layers props", "rLine")}</div>
        )}
        {active === "ホーム" && !t && (
          <button
            title={
              expanded ? "クイックツールに戻す" : "すべての編集ツールを表示"
            }
            aria-pressed={expanded}
            onClick={() => {
              setFull(!expanded);
              collapse(false);
            }}
          >
            <PanelTopOpen />
          </button>
        )}
        <button
          title={compact ? "リボンを展開" : "リボンを折りたたむ"}
          onClick={() => collapse(!compact)}
        >
          {compact ? <ChevronDown /> : <ChevronUp />}
        </button>
      </div>
      <div
        ref={band}
        className={"rBand" + (shortcuts ? " shortcuts" : "")}
        onMouseDown={(ev) => {
          if ((ev.target as Element).closest("button")) ev.preventDefault();
        }}
      >
        {shortcuts ? (
          <>
            <Group name="スライド">{large("newSlide duplicateSlide")}</Group>
            <Group name="挿入">{children}</Group>
            <Group name="研究">{large("references check")}</Group>
          </>
        ) : active === "ホーム" ? (
          <>
            <Group name="クリップボード">
              {large("paste")}
              <div className="officeTriple">
                {buttons("cut copy paint", "rLine")}
              </div>
            </Group>
            <Group name="スライド">
              {large("newSlide")}
              <div className="officeTriple">
                {layoutMenu}
                {buttons("duplicateSlide sections", "rLine")}
              </div>
            </Group>
            {graphic ? (
              <>
                {" "}
                {shapeStyle}
                {labelControls}
                {labelControls ? (
                  <>
                    {font}
                    {paragraph}
                  </>
                ) : (
                  <>
                    {arrange}
                    <Group name="オブジェクト">
                      {pair("front back")}
                      {pair("group lock")}
                    </Group>
                  </>
                )}
              </>
            ) : (
              <>
                {font}
                {paragraph}
              </>
            )}
            <Group name="図形描画">
              <div className="drawingGallery">
                {(
                  [
                    "rightArrow",
                    "triangle",
                    "diamond",
                    "star5",
                    "chevron",
                    "hexagon",
                    "plus",
                    "parallelogram",
                    "wedgeRectCallout",
                    "downArrow",
                    "pentagon",
                    "trapezoid",
                  ] as Preset[]
                ).map((p) => (
                  <button
                    key={p}
                    title={shapes[p][0] + "を挿入"}
                    onClick={() => insert("rect", "", p)}
                  >
                    <svg viewBox="0 0 100 100">
                      <polygon points={shapes[p][1]} />
                    </svg>
                  </button>
                ))}
              </div>
              {children}
            </Group>
            <Group name="編集">
              <div className="officeTriple">
                {buttons("find replace all", "rLine")}
              </div>
            </Group>
            <Group name="研究">{pair("references check")}</Group>
          </>
        ) : active === "研究" ? (
          <>
            <Group name="図版">{pair("paperFigure compareImages")}</Group>
            <Group name="組版">
              {large("tex math")}
              {pair("derivation macros")}
              {large("chem")}
            </Group>
            <Group name="ブロック">{large("theorem code markdown")}</Group>
            <Group name="参照">
              {pair("number xref")}
              {large("references")}
            </Group>
            <Group name="データ">
              {pair("table chart")}
              {large("figure simulation")}
              {pair("cellLink notebook")}
            </Group>
            <Group name="発表">
              {large("check")}
              {pair("talks questions")}
            </Group>
          </>
        ) : active === "挿入" ? (
          <>
            <Group name="ページ">
              {large("newSlide bulk")}
              {pair("templates sections")}
              {large("footer")}
            </Group>
            <Group name="移動">{pair("thumbnailIndex actionButton")}</Group>
            <Group name="メディア">{large("media simulation ink")}</Group>
            <Group name="ダイアグラム">
              {large("graphics")}
              {pair("process tree")}
              {pair("cycle decision")}
            </Group>
            <Group name="表">
              <TablePicker insert={insert} />
              {large("table chart")}
            </Group>
            <Group name="図版">
              {large("image icons")}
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
              {large("tex")}
              {pair("fraction integral")}
              {pair("matrix sum")}
            </Group>
            <Group name="研究">{large("references check")}</Group>
          </>
        ) : active === "デザイン" ? (
          <>
            <Group name="テーマ">
              {large("templates master")}
              <div className="rThemes">
                {palettes.map((colors, i) => (
                  <button
                    key={i}
                    title={"配色 " + themeNames[i]}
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
              </div>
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
              {pair("fontReplace colorReplace")}
            </Group>
          </>
        ) : active === "画面切り替え" ? (
          <>
            <Group name="すべての効果">{large("transitionGallery")}</Group>
            <Group name="切り替え効果">
              {["なし", ...Object.values(classic)].map((v, i) => {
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
            <Group name="設定">{large("autoTime applyTransition play")}</Group>
          </>
        ) : active === "アニメーション" ? (
          <>
            <Group name="アニメーション">
              {large("fxGallery addFx timeline removeFx")}
            </Group>
            <Group name="コピー">{large("copyFx")}</Group>
            <Group name="効果">
              {Object.entries(classic).map(([key, v], i) => {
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
            <Group name="再生">{large("play")}</Group>
          </>
        ) : active === "スライドショー" ? (
          <>
            <Group name="スライドショーの開始">
              {large("start play desk")}
            </Group>
            <Group name="再生設定">{large("shows autoTime rehearsal")}</Group>
            <Group name="発表の準備">
              {large("talks practice notes skip sorter timeline")}
            </Group>
          </>
        ) : active === "校閲" ? (
          <>
            <Group name="コメント">{large("comments")}</Group>
            <Group name="確認">
              {large("check references find shareCopy")}
            </Group>
          </>
        ) : active === "表示" ? (
          <>
            <Group name="表示モード">
              {large("sorter outlineView master notes handouts")}
            </Group>
            <Group name="表示">
              {pair("ruler grid")}
              {pair("guides thumbs")}
              {large("layers props")}
            </Group>
            <Group name="ズーム">{large("out fit in")}</Group>
            <Group name="編集">{pair("find replace")}</Group>
          </>
        ) : (
          <>
            {graphic ? shapeStyle : font}
            {labelControls && (
              <Group name="図形の変更">
                <div className="shapeStrip">
                  <button
                    title="四角形に変更"
                    onClick={() => change({ kind: "rect", preset: undefined })}
                  >
                    <svg viewBox="0 0 100 100">
                      <polygon points="0,0 100,0 100,100 0,100" />
                    </svg>
                  </button>
                  <button
                    title="楕円に変更"
                    onClick={() =>
                      change({ kind: "ellipse", preset: undefined })
                    }
                  >
                    <svg viewBox="0 0 100 100">
                      <ellipse
                        cx="50"
                        cy="50"
                        rx="49"
                        ry="44"
                        fill="currentColor"
                      />
                    </svg>
                  </button>
                  {(Object.keys(shapes) as Preset[]).map((k) => (
                    <button
                      key={k}
                      title={shapes[k][0] + "に変更"}
                      onClick={() => change({ kind: "rect", preset: k })}
                    >
                      <svg viewBox="0 0 100 100">
                        <polygon points={shapes[k][1]} />
                      </svg>
                    </button>
                  ))}
                </div>
              </Group>
            )}
            {labelControls}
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
      {(["left", "right"] as const).map(
        (direction) =>
          edges[direction] && (
            <button
              key={direction}
              className={"rScroll " + direction}
              onMouseDown={(ev) => ev.preventDefault()}
              title={
                direction === "left"
                  ? "リボンを左にスクロール"
                  : "リボンを右にスクロール"
              }
              onClick={() => {
                const el = band.current!;
                el.scrollBy({
                  left: el.clientWidth * (direction === "left" ? -0.75 : 0.75),
                  behavior: "smooth",
                });
              }}
            >
              {direction === "left" ? <ChevronLeft /> : <ChevronRight />}
            </button>
          ),
      )}
    </div>
  );
}
