import { blue, ink, type Slide } from "./model";

// The deck stores the index, so append new palettes in order.
const themes = {
  ブルー: [blue, ink, "#eff5ff"],
  ティール: ["#00857c", "#0d3837", "#e1f5ef"],
  オレンジ: ["#d7502c", "#41291e", "#fff1e5"],
  バイオレット: ["#793fd9", "#242043", "#eeeaff"],
  スレート: ["#466879", "#1e313d", "#e9f0f3"],
  ローズ: ["#be376c", "#451f38", "#fcebf1"],
  ボルドー: ["#8e2a35", "#311f26", "#fbf5e9"],
  オーシャン: ["#007380", "#071e32", "#aaf6ea"],
  フォレスト: ["#27614c", "#102d27", "#e1ecd7"],
  朱色: ["#c33820", "#261f20", "#ffebe0"],
  インディゴ: ["#37458c", "#151d48", "#e7ebff"],
  ライラック: ["#7048af", "#291948", "#e5dafa"],
};

export const palettes = Object.values(themes);
export const themeNames = Object.keys(themes);

// Compare the WCAG contrast ratios for the palette ink and white.
export function contrastingText(background: string, dark: string) {
  function luminance(hex: string) {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const bg = luminance(background) + 0.05;
  const fg = luminance(dark) + 0.05;
  return bg / fg > 1.05 / bg ? dark : "#ffffff";
}

export function themed(s: Slide, colors: string[], previous = palettes[0]) {
  const swap = (c: string) => colors[previous.indexOf(c)] ?? c;
  return {
    ...s,
    bg: swap(s.bg),
    items: s.items.map((t) => ({
      ...t,
      color: swap(t.color),
      borderColor: t.borderColor && swap(t.borderColor),
      tableHeader: t.tableHeader && swap(t.tableHeader),
    })),
  };
}
