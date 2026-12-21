import { useState, useRef, useId, type ReactNode } from "react";
import { ArrowDownRight, ChevronDown } from "lucide-react";
import type { Item } from "./model";
import { FontOptions } from "./FontOptions";

export function Flyout({
  title,
  icon,
  children,
  mode = "",
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  mode?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId(),
    panel = useRef<HTMLDivElement>(null);
  return (
    <>
      <button
        type="button"
        className={"flyTrigger " + mode}
        title={title}
        aria-label={title}
        popoverTarget={id}
        onClick={(ev) => {
          const rect = ev.currentTarget.getBoundingClientRect(),
            node = panel.current!;
          node.style.left =
            Math.max(
              5,
              Math.min(innerWidth - Number(node.dataset.width) - 8, rect.left),
            ) + "px";
          node.style.top = rect.bottom + 4 + "px";
          node.style.maxHeight = innerHeight - rect.bottom - 12 + "px";
        }}
      >
        {icon}
      </button>
      <div
        id={id}
        ref={panel}
        className="rFlyout"
        popover="auto"
        onBeforeToggle={(ev) => setOpen(ev.newState === "open")}
        data-width={mode === "launcher" ? 310 : 238}
        style={{ width: mode === "launcher" ? 310 : 238 }}
        role="group"
        aria-label={title}
        onKeyDown={(ev) => {
          ev.stopPropagation();
          if (ev.key === "Escape") {
            ev.preventDefault();
            panel.current?.hidePopover();
          }
        }}
        onClick={(ev) => {
          if ((ev.target as Element).closest("button"))
            panel.current?.hidePopover();
        }}
      >
        {open && children}
      </div>
    </>
  );
}
const themes = [
  "#ffffff",
  "#000000",
  "#e7e6e6",
  "#44546a",
  "#4472c4",
  "#ed7d31",
  "#a5a5a5",
  "#ffc000",
  "#5b9bd5",
  "#70ad47",
];
const standard = [
  "#c00000",
  "#ff0000",
  "#ffc000",
  "#ffff00",
  "#92d050",
  "#00b050",
  "#00b0f0",
  "#0070c0",
  "#002060",
  "#7030a0",
];
function tint(hex: string, level: number) {
  const amount = (
    hex === "#ffffff"
      ? [-0.05, -0.15, -0.25, -0.35, -0.5]
      : hex === "#000000"
        ? [0.5, 0.35, 0.25, 0.15, 0.05]
        : [0.8, 0.6, 0.4, -0.25, -0.5]
  )[level];
  return (
    "#" +
    hex
      .slice(1)
      .match(/../g)!
      .map((c) => {
        const v = parseInt(c, 16);
        return Math.round(v + (amount > 0 ? 255 - v : v) * amount)
          .toString(16)
          .padStart(2, "0");
      })
      .join("")
  );
}
export function Palette({
  title,
  apply,
  value,
}: {
  title: string;
  apply: (color: string) => void;
  value: string;
}) {
  const row = (colors: string[]) => (
    <div className="swatchRow">
      {colors.map((hex, i) => (
        <button
          key={i}
          title={hex}
          aria-label={hex}
          aria-pressed={value.toLowerCase() === hex}
          style={{ background: hex }}
          onClick={() => apply(hex)}
        />
      ))}
    </div>
  );
  return (
    <Flyout title={title + "の一覧"} icon={<ChevronDown />} mode="splitArrow">
      <strong>テーマの色</strong>
      {row(themes)}
      <div style={{ height: 4 }} />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i}>{row(themes.map((hex) => tint(hex, i)))}</div>
      ))}
      <strong>標準の色</strong>
      {row(standard)}
      <label className="otherColor">
        <input
          type="color"
          value={value || "#ffffff"}
          onChange={(ev) => apply(ev.target.value)}
        />
        その他の色
      </label>
    </Flyout>
  );
}
export const sizes = [
  8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 44, 48, 54, 60,
  66, 72, 80, 88, 96,
];
export function Details({
  f,
  change,
  paragraph = false,
}: {
  f: Item;
  change: (a: Partial<Item>) => void;
  paragraph?: boolean;
}) {
  return (
    <Flyout
      title={paragraph ? "段落の詳細設定" : "フォントの詳細設定"}
      mode="launcher"
      icon={<ArrowDownRight />}
    >
      <strong>{paragraph ? "段落" : "フォント"}の詳細設定</strong>
      <div className="detailFields">
        {paragraph ? (
          <>
            <label>
              配置
              <select
                value={f.align}
                onChange={(e) =>
                  change({ align: e.target.value as Item["align"] })
                }
              >
                <option value="left">左揃え</option>
                <option value="center">中央揃え</option>
                <option value="right">右揃え</option>
              </select>
            </label>
            <label>
              行間（倍）
              <input
                type="number"
                min={0.5}
                max={5}
                step={0.05}
                key={f.id}
                defaultValue={f.lineHeight ?? 1.4}
                onChange={(e) => {
                  const v = e.target.valueAsNumber;
                  if (v >= 0.5 && v <= 5) change({ lineHeight: v });
                }}
              />
            </label>
          </>
        ) : (
          <>
            <label>
              フォント
              <select
                value={f.font}
                onChange={(e) => change({ font: e.target.value })}
              >
                <FontOptions />
              </select>
            </label>
            <label>
              文字間隔（px）
              <input
                type="number"
                min={-5}
                max={50}
                step={0.5}
                defaultValue={f.spacing ?? 0}
                key={f.id}
                onChange={(e) => {
                  const v = e.target.valueAsNumber;
                  if (v >= -5 && v <= 50) change({ spacing: v });
                }}
              />
            </label>
            {(
              [
                ["bold", "太字"],
                ["italic", "斜体"],
                ["underline", "下線"],
                ["strike", "取り消し線"],
              ] as const
            ).map(([k, label]) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={!!f[k]}
                  onChange={() => change({ [k]: !f[k] })}
                />
                {label}
              </label>
            ))}
          </>
        )}
        <div
          className="typeSample"
          style={{
            fontFamily: f.font,
            fontWeight: f.bold ? 700 : 400,
            fontStyle: f.italic ? "italic" : "normal",
            letterSpacing: f.spacing,
            lineHeight: f.lineHeight ?? 1.4,
            textAlign: f.align,
            textDecoration: [
              f.underline ? "underline" : "",
              f.strike ? "line-through" : "",
            ].join(" "),
          }}
        >
          プレゼンテーション
          <br />
          Aa Bb 123
        </div>
        <button>閉じる</button>
      </div>
    </Flyout>
  );
}
