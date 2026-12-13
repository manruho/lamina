import type { Preset } from "./shapes";
type TextExtras = {
  strike?: boolean;
  script?: "super" | "sub" | "normal";
  highlight?: string;
};
export type Run = TextExtras & {
  start: number;
  end: number;
  size: number;
  color: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
};
export type Kind =
  | "text"
  | "math"
  | "rect"
  | "ellipse"
  | "line"
  | "arrow"
  | "audio"
  | "video"
  | "simulation"
  | "image"
  | "wave"
  | "chart"
  | "table";
export type Axis = {
  title?: string;
  min?: number;
  max?: number;
  log?: boolean;
};
export type Reference = {
  title: string;
  authors: string;
  year: string;
  journal: string;
  doi: string;
};
export type Item = TextExtras & {
  tableHeader?: string;
  banded?: boolean;
  firstColumn?: boolean;
  spacing?: number;
  mask?: "ellipse" | Preset;
  alt?: string;
  autoplay?: boolean;
  repeat?: boolean;
  mediaName?: string;
  simulation?: { source: string; values: number[] };
  citation?: Reference;
  numbered?: boolean;
  numberAs?: string;
  xref?: string;
  theorem?: boolean;
  diagramSource?: string;
  language?: string;
  highlights?: string;
  from?: string;
  to?: string;
  dashed?: boolean;
  both?: boolean;
  fillOpacity?: number;
  labelColor?: string;
  valign?: "top" | "middle" | "bottom";
  panX?: number;
  panY?: number;
  imageZoom?: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  link?: string;
  xAxis?: Axis;
  yAxis?: Axis;
  regression?: boolean;
  errorBars?: boolean;
  runs?: Run[];
  inlineTex?: boolean;
  preset?: Preset;
  noFill?: boolean;
  id: string;
  kind: Kind;
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  value: string;
  color: string;
  size: number;
  bold: boolean;
  align: "left" | "center" | "right";
  font: string;
  locked?: boolean;
  hidden?: boolean;
  group?: string;
  italic?: boolean;
  underline?: boolean;
  opacity?: number;
  lineHeight?: number;
  radius?: number;
  stroke?: number;
  borderColor?: string;
  chartType?: "bar" | "line" | "area" | "pie" | "scatter" | "heatmap";
  shadow?: boolean;
  flipX?: boolean;
  flipY?: boolean;
  crop?: "contain" | "cover" | "fill";
  animation?:
    | "fade"
    | "slide"
    | "zoom"
    | "wipe"
    | "rise"
    | "drop"
    | "twirl"
    | "iris"
    | "turn";
  cue?: number;
  trigger?: "click" | "with" | "after";
  delay?: number;
  duration?: number;
  exit?: boolean;
};
export type CommentThread = {
  id: string;
  resolved: boolean;
  messages: { author: string; body: string; time: number }[];
};
export type CustomShow = { name: string; pages: string[] };
export type Footer = {
  text: string;
  date: string;
  number: boolean;
  total: boolean;
  omitFirst: boolean;
  color: string;
  start: number;
};
export type Slide = {
  section?: string;
  comments?: CommentThread[];
  advanceSeconds?: number;
  timings?: number[];
  transitionDuration?: number;
  exclude?: number[];
  appendix?: boolean;
  seconds?: number;
  practice?: number;
  skip?: boolean;
  masterId?: string;
  origin?: string;
  name?: string;
  id: string;
  items: Item[];
  bg: string;
  notes: string;
  transition: string;
};
export type Deck = {
  footer?: Footer;
  shows?: CustomShow[];
  loop?: boolean;
  minutes?: number;
  paper?: "A0" | "A1" | "A4";
  macros?: string;
  references?: Reference[];
  masters?: Slide[];
  defaultMaster?: string;
  palette?: number;
  version: 1;
  id: string;
  title: string;
  width: number;
  slides: Slide[];
};
export const uid = () => crypto.randomUUID();
export const blue = "#275bed",
  ink = "#102142";
export function item(
  kind: Kind,
  x = 360,
  y = 245,
  w = 530,
  h = 120,
  value = "",
  size = 36,
  color = ink,
  bold = false,
): Item {
  return {
    id: uid(),
    kind,
    x,
    y,
    w,
    h,
    angle: 0,
    value,
    size,
    color,
    bold,
    align: "left",
    font: "sans-serif",
  };
}
export const slide = (items: Item[] = []): Slide => ({
  id: uid(),
  items,
  bg: "#ffffff",
  transition: "なし",
  notes: "",
});
export function headingItem(s: Slide) {
  const text = s.items.filter(
    (t) => t.kind === "text" && !t.hidden && t.value.trim(),
  );
  return text.sort((a, b) => b.size - a.size || a.y - b.y)[0];
}
export function slideHeading(s: Slide) {
  const first = headingItem(s);
  return first?.value.trim().split("\n")[0] || s.name || "無題のスライド";
}
export const blank = (): Deck => ({
  version: 1,
  id: uid(),
  title: "無題のプレゼンテーション",
  width: 1280,
  slides: [slide()],
});
const title = (v: string, x: number, y: number, w: number, s: number) =>
  item("text", x, y, w, s * 1.5, v, s, ink, true);
const label = (v: string, x: number, y: number) =>
  item("text", x, y, 460, 36, v, 20, blue, true);
const line = (x: number, y: number, w: number) =>
  item("rect", x, y, w, 5, "", 1, blue);
const heading = (v: string) => [title(v, 74, 58, 1100, 48), line(76, 145, 72)];
export function example(): Deck {
  const cover = slide([
    item("wave", 0, 0, 1280, 720, "interference"),
    line(84, 101, 48),
    label("PHYSICS    /    RESEARCH SEMINAR", 150, 89),
    title("波の干渉と", 78, 188, 590, 76),
    title("重ね合わせの原理", 78, 287, 648, 76),
    item("text", 84, 424, 600, 62, "波動現象の理論と実験的検証", 33, "#475979"),
    item("text", 84, 574, 510, 48, "物理学研究室　 山田 太郎", 25, ink, true),
    item("text", 84, 620, 480, 44, "2026.04.15", 22, "#566783"),
  ]);
  cover.notes = "波が重なるとき、振幅がどのように変化するかを紹介します。";
  const agenda = slide([
    ...heading("本日の内容"),
    ...[
      "研究背景と目的",
      "重ね合わせの原理",
      "実験方法と結果",
      "まとめと今後の展望",
    ].flatMap((t, i) => [
      label("0" + (i + 1), 86, 222 + i * 104),
      title(t, 181, 209 + i * 104, 850, 34),
      item("rect", 84, 288 + i * 104, 1080, 2, "", 1, "#e2e9fa"),
    ]),
  ]);
  const waves = Array.from({ length: 81 }, (_, i) => {
    const phase = (i * Math.PI) / 20;
    const a = Math.round(100 * Math.sin(phase));
    const b = Math.round(100 * Math.sin(phase + Math.PI / 3));
    return [i, (a + b) / 100, a / 100, b / 100].join(",");
  });
  const graph = item(
    "chart",
    615,
    193,
    575,
    390,
    ["位置,合成波,波 1,波 2", ...waves].join("\n"),
    30,
    blue,
  );
  graph.chartType = "line";
  graph.xAxis = { title: "位置 (cm)" };
  graph.yAxis = { title: "変位 (mm)" };
  const bg = slide([
    ...heading("研究背景と目的"),
    title("波の干渉とは", 80, 214, 500, 35),
    item(
      "text",
      80,
      305,
      485,
      340,
      "複数の波が同じ場所で重なると、互いに強め合ったり弱め合ったりする。\n\n本研究では、位相差と合成波の振幅の関係を調べる。",
      28,
    ),
    graph,
  ]);
  const theory = slide([
    ...heading("重ね合わせの原理"),
    item(
      "text",
      83,
      210,
      1100,
      80,
      "合成波の変位は、それぞれの波の変位の和で表される。",
      32,
    ),
    item("rect", 80, 316, 1120, 175, "", 1, "#eff5ff"),
    item("math", 90, 328, 1100, 145, "y(x,t) = y_1(x,t) + y_2(x,t)", 48, blue),
    item(
      "text",
      83,
      546,
      1080,
      100,
      "同位相では振幅が最大になり、逆位相では互いに打ち消し合う。",
      28,
    ),
  ]);
  const result = slide([
    ...heading("実験方法と結果"),
    {
      ...graph,
      id: uid(),
      x: 70,
      w: 655,
      h: 405,
      chartType: "scatter",
      errorBars: true,
      xAxis: { title: "位相差 (°)", min: 0, max: 180 },
      yAxis: { title: "合成波の振幅 (mm)", min: 0, max: 2.2 },
      value:
        "位相差,平均,SD\n0,1.98,0.08\n30,1.95,0.07\n60,1.71,0.09\n90,1.42,0.08\n120,1.02,0.06\n150,0.51,0.09\n180,0.04,0.03",
    },
    item(
      "text",
      120,
      607,
      625,
      40,
      "図 1　位相差ごとの平均と標準偏差（架空データ）",
      21,
      "#475979",
    ),
    title("位相差と振幅", 768, 216, 440, 36),
    item(
      "text",
      768,
      302,
      425,
      330,
      "振幅 1 mm の正弦波を2つ重ね、位相差を30°ずつ変えて合成波の振幅を測定した。\n\n位相差が180°に近づくほど振幅は小さくなった。",
      28,
    ),
  ]);
  result.notes = "説明用の架空データ。各条件での平均と標準偏差を示しています。";
  const end = slide([
    ...heading("まとめと今後の展望"),
    item(
      "text",
      88,
      231,
      1040,
      370,
      "・合成波の振幅は位相差によって変化する。\n\n・今後は周波数が異なる場合についても検証する。",
      34,
    ),
  ]);
  return {
    ...blank(),
    title: "波の干渉と重ね合わせの原理",
    slides: [cover, agenda, bg, theory, result, end],
  };
}
export function layout(i: number, width: number) {
  const w = width - 150;
  return [
    [],
    [
      title("タイトル", 74, 255, w, 58),
      item("text", 74, 370, w, 100, "サブタイトル", 32),
    ],
    [
      title("タイトル", 74, 60, w, 50),
      item("text", 74, 195, w, 445, "本文", 32),
    ],
    [
      title("タイトル", 74, 60, w, 50),
      item("text", 74, 195, w / 2 - 15, 445, "左の列", 32),
      item("text", width / 2 + 15, 195, w / 2 - 15, 445, "右の列", 32),
    ],
    [title("タイトル", 74, 60, w, 50)],
    [title("セクション", 74, 282, w, 62), line(74, 410, 95)],
  ][i];
}
