import type { Item } from "./model";
import { patchItem } from "./runs";
export const japaneseFonts = {
  "Zen Kaku Gothic New": "Zen 角ゴシック New",
  "Shippori Mincho": "しっぽり明朝",
  "Zen Maru Gothic": "Zen 丸ゴシック",
};
export const latinFonts = {
  Inter: "Inter",
  "DM Sans": "DM Sans",
  "Source Sans 3": "Source Sans 3",
  "Barlow Condensed": "Barlow Condensed",
  "Playfair Display": "Playfair Display",
  "Crimson Text": "Crimson Text",
  "DM Serif Text": "DM Serif Text",
  "IBM Plex Mono": "IBM Plex Mono",
  "Space Mono": "Space Mono",
};
export const systemFonts = {
  "sans-serif": "ゴシック",
  serif: "明朝",
  monospace: "等幅",
  "Yu Gothic": "游ゴシック",
  "Yu Mincho": "游明朝",
  Meiryo: "メイリオ",
  "Hiragino Sans": "ヒラギノ角ゴ",
  "Noto Sans JP": "Noto Sans JP",
  "Noto Serif JP": "Noto Serif JP",
  Arial: "Arial",
  Calibri: "Calibri",
  Georgia: "Georgia",
  "Times New Roman": "Times New Roman",
  Verdana: "Verdana",
  "Courier New": "Courier New",
  Consolas: "Consolas",
};
export const fonts: Record<string, string> = {
  ...systemFonts,
  ...japaneseFonts,
  ...latinFonts,
};
export const officeFont = (font: string) =>
  font === "serif"
    ? "Yu Mincho"
    : font === "monospace"
      ? "MS Gothic"
      : font === "sans-serif"
        ? "Yu Gothic"
        : font;
export function copyStyle(t: Item) {
  const {
    size,
    font,
    bold,
    italic,
    underline,
    script,
    strike,
    highlight,
    spacing,
    color,
    align,
    lineHeight,
    opacity,
    shadow,
    borderColor,
    stroke,
    noFill,
    radius,
    fillOpacity,
    labelColor,
    valign,
    both,
    dashed,
  } = t;
  return {
    size,
    font,
    bold,
    italic,
    underline,
    script,
    strike,
    highlight,
    spacing,
    color,
    align,
    lineHeight,
    opacity,
    shadow,
    borderColor,
    stroke,
    noFill,
    radius,
    fillOpacity,
    labelColor,
    valign,
    both,
    dashed,
  };
}
export function paragraph(
  t: Item,
  kind: string,
  from = 0,
  to = t.value.length,
) {
  const lines = t.value.split("\n");
  let pos = 0;
  const target = lines
    .map((line, i) => {
      const start = pos;
      pos += line.length + 1;
      return { line, start, i };
    })
    .filter(
      ({ line, start }) =>
        start <= to &&
        start + line.length >= from &&
        (from === to || start < to),
    );
  const current = kind === "bullet" ? /^([\s]*)• / : /^([\s]*)\d+\. /;
  const remove = target.every(({ line }) => current.test(line));
  let result = t;
  for (const [index, { line, start }] of [...target.entries()].reverse()) {
    const changed =
      kind === "indent"
        ? "　" + line
        : kind === "outdent"
          ? line.replace(/^(　|\t| {1,4})/, "")
          : line.replace(
              /^([\s]*)(?:• |\d+\. )?/,
              (_, spaces) =>
                spaces +
                (remove ? "" : kind === "bullet" ? "• " : index + 1 + ". "),
            );
    result = patchItem(result, {
      value:
        result.value.slice(0, start) +
        changed +
        result.value.slice(start + line.length),
    });
  }
  return result;
}
