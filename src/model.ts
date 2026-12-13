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
export type Region = { x: number; y: number; w: number; h: number };
export type PaperSource = {
  name: string;
  page: number;
  figure: string;
  region: Region;
  snapshot: string;
};
export type CellLink = {
  source: string;
  row: number;
  column: number;
  before: string;
  after: string;
};
export type Item = TextExtras & {
  derivation?: string[];
  cellLink?: CellLink;
  paperSource?: PaperSource;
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
  questions?: { question: string; answer: string; appendix?: string }[];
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
const line = (x: number, y: number, w: number) =>
  item("rect", x, y, w, 5, "", 1, blue);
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
