import { useState } from "react";
import { Check, X, Plus, PanelsTopLeft } from "lucide-react";
import {
  item,
  slide,
  blue,
  ink,
  type Slide,
  type Deck,
  blank,
  uid,
} from "./model";
import { Render } from "./Visual";
export const palettes = [
  [blue, ink, "#eff5ff"],
  ["#00857c", "#0d3837", "#e1f5ef"],
  ["#d7502c", "#41291e", "#fff1e5"],
  ["#793fd9", "#242043", "#eeeaff"],
  ["#466879", "#1e313d", "#e9f0f3"],
  ["#be376c", "#451f38", "#fcebf1"],
];
function templates() {
  const text = (
    x: number,
    y: number,
    w: number,
    v: string,
    size = 27,
    c = ink,
    bold = false,
  ) =>
    item(
      "text",
      x,
      y,
      w,
      Math.ceil(size * 1.5 * v.split("\n").length),
      v,
      size,
      c,
      bold,
    );
  const rect = (x: number, y: number, w: number, h: number, c: string) =>
    item("rect", x, y, w, h, "", 1, c);
  const head = (tag: string, title: string) => [
    text(74, 55, 1000, tag, 19, blue, true),
    text(72, 96, 1100, title, 46, ink, true),
  ];
  const pale = palettes[0][2],
    white = "#ffffff";
  const centered = (
    x: number,
    y: number,
    w: number,
    v: string,
    size: number,
    color = ink,
  ) => ({ ...text(x, y, w, v, size, color, true), align: "center" as const });
  return [
    slide([
      rect(0, 0, 1280, 720, ink),
      ...Array.from({ length: 10 }, (_, i) => ({
        ...item(
          "ellipse",
          744 + i * 29,
          62 + i * 18,
          600 - i * 32,
          600 - i * 32,
          "",
          1,
          ink,
        ),
        stroke: 3,
        borderColor: i % 3 ? blue : white,
      })),
      rect(78, 113, 50, 6, blue),
      text(148, 99, 540, "RESEARCH   /   2026", 21, white, true),
      text(74, 215, 710, "研究発表のタイトル", 65, white, true),
      text(78, 335, 620, "研究の背景とアプローチ", 31, white),
      text(78, 575, 615, "所属　　氏名", 25, white),
    ]),
    slide([
      ...head("01    /    OVERVIEW", "研究の概要"),
      ...["背景", "課題", "目的"].flatMap((t, i) => {
        const x = 72 + 385 * i;
        return [
          rect(x, 224, 360, 360, pale),
          text(x + 30, 265, 260, "0" + (i + 1), 26, blue, true),
          text(x + 30, 329, 270, t, 39, ink, true),
          text(
            x + 30,
            423,
            300,
            [
              "先行研究の成果と\n現在の状況",
              "解決すべき問題と\nその重要性",
              "本研究のねらいと\n検証する仮説",
            ][i],
            25,
          ),
        ];
      }),
    ]),
    slide([
      ...head("02    /    METHOD", "実験の流れ"),
      rect(202, 314, 876, 4, blue),
      ...["試料準備", "測定", "解析", "評価"].flatMap((v, i) => {
        const x = 188 + i * 300;
        return [
          item("ellipse", x - 47, 269, 94, 94, "", 1, blue),
          centered(x - 42, 291, 84, String(i + 1), 34, white),
          centered(x - 125, 415, 250, v, 32),
          centered(
            x - 125,
            493,
            250,
            ["条件設定", "データ収集", "統計処理", "仮説の検証"][i],
            22,
            blue,
          ),
        ];
      }),
    ]),
    slide([
      ...head("03    /    THEORY", "理論モデル"),
      rect(74, 223, 1132, 219, pale),
      item(
        "math",
        100,
        241,
        1080,
        176,
        "f(x) = \\frac{1}{\\sqrt{2\\pi}\\sigma} \\exp\\left(-\\frac{(x-\\mu)^2}{2\\sigma^2}\\right)",
        46,
        blue,
      ),
      text(78, 508, 1080, "μ は平均、σ は標準偏差を表す。", 31),
      text(78, 579, 1080, "平均を中心に左右対称な分布となる。", 26),
    ]),
    slide([
      ...head("04    /    RESULTS", "測定結果"),
      {
        ...item(
          "chart",
          66,
          190,
          708,
          448,
          "時間,条件 A,条件 B\n0,1,1\n2,2,1\n4,3,2\n6,5,3\n8,6,4\n10,8,5",
          26,
          blue,
        ),
        chartType: "line",
      },
      rect(820, 207, 385, 401, pale),
      text(863, 260, 320, "条件 A", 28, ink, true),
      text(860, 322, 325, "+60%", 80, blue, true),
      text(864, 483, 306, "最終時点での\n条件 B との差", 27),
    ]),
    slide([
      ...head("05    /    COMPARISON", "手法の比較"),
      item(
        "table",
        74,
        218,
        1132,
        340,
        "手法,精度,処理時間,データ数\n従来法,82.0%,32 秒,100\n提案法,91.0%,24 秒,100",
        28,
      ),
      text(75, 590, 1070, "同一データセットを使用した評価結果", 22),
    ]),
    slide([
      ...head("06    /    CONCLUSION", "まとめと今後の展望"),
      ...[
        "本研究で明らかになったこと",
        "結果から得られる示唆",
        "残された課題と次の実験",
      ].flatMap((t, i) => [
        text(83, 235 + 126 * i, 84, "0" + (i + 1), 30, blue, true),
        text(207, 230 + 126 * i, 975, t, 34),
        rect(80, 313 + 126 * i, 1120, 3, pale),
      ]),
    ]),
    slide([
      rect(0, 0, 1280, 720, blue),
      centered(80, 224, 1120, "Q & A", 108, white),
      centered(80, 420, 1120, "ご清聴ありがとうございました", 32, white),
    ]),
  ];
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
    })),
  };
}
export function Gallery({
  width,
  close,
  add,
  create,
}: {
  width: number;
  close: () => void;
  add: (s: Slide) => void;
  create: (d: Deck) => void;
}) {
  const [index, set] = useState(0);
  const [original] = useState(templates);
  const slides = original.map((s) => themed(s, palettes[index]));
  return (
    <div className="overlay" onClick={close}>
      <section className="gallery" onClick={(ev) => ev.stopPropagation()}>
        <h3>
          <PanelsTopLeft />
          研究発表
          <b />
          <div className="swatches">
            {palettes.map(([c], i) => (
              <button
                key={c}
                title={c}
                style={{ background: c }}
                onClick={() => set(i)}
              >
                {index === i && <Check />}
              </button>
            ))}
          </div>
          <b />
          <button
            className="primary"
            onClick={() =>
              create({ ...blank(), slides, title: "研究発表", palette: index })
            }
          >
            <Plus />
            全8枚で新規作成
          </button>
          <button title="閉じる" onClick={close}>
            <X />
          </button>
        </h3>
        <div className="templates">
          {slides.map((s, i) => (
            <button
              key={s.id}
              onClick={() => {
                const r = width / 1280;
                add({
                  ...s,
                  id: uid(),
                  items: s.items.map((t) => ({
                    ...t,
                    x: t.x * r,
                    w: t.w * r,
                    size: t.size * r,
                  })),
                });
                close();
              }}
            >
              <div className="preview">
                <div
                  className="paper"
                  style={{
                    width: 1280,
                    transform: "scale(calc(100cqw / 1280px))",
                    background: s.bg,
                  }}
                >
                  <Render s={s} />
                </div>
              </div>
              <div className="row">
                {
                  [
                    "表紙",
                    "概要",
                    "プロセス",
                    "理論",
                    "結果",
                    "比較",
                    "結論",
                    "質疑応答",
                  ][i]
                }
                <Plus size={16} />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
