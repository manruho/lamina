import { connect } from "../diagram";
import {
  blank,
  ink,
  item,
  slide,
  type Deck,
  type Item,
  type Slide,
} from "../model";
import source from "./cancellation.js?raw";
import poster from "./cancellation.png?inline";

const teal = "#007669",
  mint = "#52ebc3",
  pale = "#e4f7f2",
  muted = "#475979";

function coverArt() {
  const lines = Array.from({ length: 42 }, (_, i) => {
    const peak = 12 + i * 7;
    return `<path d="M0 310 C130 310 134 ${310 - peak} 224 ${310 - peak} S350 ${310 + peak} 440 ${310 + peak} S565 310 688 310"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="688" height="620" fill="none" stroke-width="1.8">
    <g stroke="${mint}">${lines}</g>
    <g stroke="#ffad68" transform="translate(0 620) scale(1 -1)">${lines}</g>
    <path stroke="white" stroke-width="3" d="M0 310H688"/>
  </svg>`;
  return "data:image/svg+xml;base64," + btoa(svg);
}

function heading(label: string, title: string) {
  return [
    item("rect", 64, 50, 40, 5, "", 1, teal),
    item("text", 120, 38, 850, 36, label, 20, teal, true),
    item("text", 62, 84, 1156, 76, title, 46, ink, true),
  ];
}

function button(
  label: string,
  target: Slide,
  x: number,
  y: number,
  w: number,
  primary = false,
): Item {
  return {
    ...item("rect", x, y, w, 76, label, 26, primary ? teal : pale, true),
    link: "#" + target.id,
    labelColor: primary ? "#ffffff" : teal,
    align: "center",
    radius: 12,
  };
}

function reference(target: Item, x: number, y: number): Item {
  return {
    ...item("text", x, y, 80, 38, "", 23, teal, true),
    xref: target.id,
    underline: true,
  };
}

function overview(entries: [string, Slide][]) {
  const rows = Array.from({ length: 81 }, (_, i) => {
    const angle = (i * Math.PI) / 20;
    const a = Math.sin(angle),
      b = Math.cos(angle);
    return [i / 2, a + b, a, b].map((v) => +v.toFixed(3)).join(",");
  });
  const agenda = slide([
    ...heading("ACOUSTICS     /     MENU", "本日の内容"),
    item("text", 64, 177, 550, 48, "発表中は項目をクリックして移動", 24, muted),
    ...entries.map(([name, page], i) =>
      button(`0${i + 1}　${name}　→`, page, 64, 248 + i * 100, 445, i === 0),
    ),
    item(
      "text",
      576,
      177,
      640,
      48,
      "位相差 90° の音を重ねると？",
      30,
      ink,
      true,
    ),
    {
      ...item(
        "chart",
        555,
        232,
        660,
        400,
        ["時間,合成音,騒音 A,制御音 B", ...rows].join("\n"),
        24,
        ink,
      ),
      chartType: "line",
      xAxis: { title: "時間 (ms)" },
      yAxis: { title: "音圧 (Pa)", min: -1.5, max: 1.5 },
      animation: "wipe",
      trigger: "with",
      duration: 0.8,
    },
  ]);
  agenda.notes =
    "50 Hz の純音を例にします。緑の騒音とオレンジの制御音を足すと、紺の波形になります。最初の項目から実演へ。";
  return agenda;
}

function coverSlide() {
  const cover = slide([
    {
      ...item("image", 732, 50, 548, 620, coverArt()),
      crop: "fill",
      alt: "逆位相の波が重なり、中央の直線になる様子",
    },
    item(
      "text",
      68,
      44,
      660,
      40,
      "音響学セミナー　 /　 波動現象の理論",
      24,
      mint,
      true,
    ),
    item(
      "text",
      62,
      180,
      680,
      184,
      "波の干渉と\nノイズキャンセリング",
      64,
      "#ffffff",
      true,
    ),
    item(
      "text",
      68,
      430,
      655,
      56,
      "重ね合わせの原理で音を消せるか？",
      34,
      "#c7d8f0",
    ),
    item("rect", 68, 578, 56, 5, "", 1, mint),
    item(
      "text",
      68,
      612,
      610,
      50,
      "物理学研究室　 /　 音響チーム",
      24,
      "#ffffff",
      true,
    ),
  ]);
  cover.bg = ink;
  cover.notes =
    "「発表」を押し、次の目次からシミュレーションを選んでください。音を足すのに、なぜ静かになるのでしょう？ 位相差と振幅比を変えて確かめます。";
  return cover;
}

function simulationSlide() {
  const live = slide([
    ...heading("研究背景と目的", "音を重ねて、白い波を消せるか？"),
    {
      ...item("simulation", 64, 186, 800, 450, poster),
      alt: "騒音 A と制御音 B、その合成音の波形と振幅",
      simulation: { source, values: [90, 1] },
      autoplay: true,
    },
    item("text", 902, 189, 315, 55, "シミュレーション", 31, teal, true),
    item(
      "text",
      902,
      252,
      315,
      115,
      "発表中、波形にカーソルを\n重ねると操作できます。",
      25,
      muted,
    ),
    item("text", 902, 367, 315, 52, "01　位相差を変える", 27, ink, true),
    item(
      "text",
      902,
      425,
      315,
      82,
      "振幅比は 1 のまま、\n0° と 180° を比較。",
      25,
      muted,
    ),
    item("text", 902, 523, 315, 52, "02　振幅比を変える", 27, ink, true),
    item(
      "text",
      902,
      578,
      315,
      86,
      "180° のまま、振幅比を\n0.5 にすると？",
      25,
      muted,
    ),
  ]);
  live.section = "実演と理論";
  live.notes =
    "緑は騒音 A、オレンジは制御音 B。白い合成音の振幅は 0° で 2 Pa、180° で 0 Pa、そこから振幅比を 0.5 にすると 0.5 Pa。編集画面では波形をダブルクリックするとコードを変更できます。";
  return live;
}

function theorySlide() {
  const noise = item("rect", 64, 195, 262, 72, "騒音 A", 28, pale, true);
  const control = item(
    "rect",
    64,
    299,
    262,
    72,
    "制御音 B",
    28,
    "#ffe8d4",
    true,
  );
  const sum = item(
    "rect",
    446,
    233,
    306,
    100,
    "耳元の音圧  A + B",
    27,
    ink,
    true,
  );
  const formula: Item = {
    ...item(
      "math",
      100,
      397,
      1030,
      140,
      String.raw`\frac{P_{\rm sum}}{P_A} = \sqrt{1 + \stepB{r^2} + 2\stepB{r} \cos \stepA{\phi}}`,
      38,
    ),
    numberAs: "式",
  };
  const theory = slide([
    ...heading("MODEL     /     理論", "音が消えるための二つの条件"),
    connect(noise, sum),
    connect(control, sum),
    ...[noise, control, sum].map((t): Item => ({
      ...t,
      align: "center",
      radius: 12,
    })),
    item(
      "text",
      800,
      190,
      420,
      175,
      "同じ周波数の正弦波を仮定。\n\n位相差 $\\phi$ と振幅比 $r=P_B/P_A$ で\n合成音の振幅が決まる。",
      24,
    ),
    item("rect", 64, 400, 1152, 134, "", 1, "#f0f5fd"),
    formula,
    reference(formula, 1114, 453),
    {
      ...item(
        "text",
        70,
        579,
        550,
        60,
        "① 位相差を 180° にすると…",
        32,
        teal,
        true,
      ),
      animation: "rise",
      cue: 0,
    },
    {
      ...item(
        "text",
        640,
        579,
        580,
        60,
        "② 振幅比が 1 のときだけ消える",
        32,
        teal,
        true,
      ),
      animation: "fade",
      cue: 1,
    },
  ]);
  theory.notes =
    "クリックで式の位相差を強調します。180° では余弦が −1 となり、残る振幅の比は |1 − r|。もう一度クリックして、振幅も一致する必要があると示します。";
  return { theory, formula };
}

function resultsSlide() {
  const readings = [
    "0,1.98,0.08",
    "30,1.95,0.07",
    "60,1.71,0.09",
    "90,1.42,0.08",
    "120,1.02,0.06",
    "150,0.51,0.09",
    "180,0.04,0.03",
  ];
  const graph: Item = {
    ...item(
      "chart",
      54,
      206,
      635,
      384,
      ["位相差,平均,SD", ...readings].join("\n"),
      24,
      teal,
    ),
    chartType: "scatter",
    errorBars: true,
    xAxis: { title: "位相差 (°)", min: 0, max: 180 },
    yAxis: { title: "合成音の振幅 (Pa)", min: 0, max: 2.2 },
    numberAs: "図",
  };
  const table: Item = {
    ...item(
      "table",
      710,
      226,
      506,
      344,
      [
        "位相差 (°),理論 (Pa),平均 (Pa),SD (Pa)",
        ...readings.map((row) => {
          const [angle, mean, sd] = row.split(",");
          const predicted = 2 * Math.cos((Number(angle) * Math.PI) / 360);
          return [angle, predicted.toFixed(2), mean, sd].join(",");
        }),
      ].join("\n"),
      22,
    ),
    numberAs: "表",
    tableHeader: "#d5f5eb",
    banded: true,
    firstColumn: true,
  };
  const results = slide([
    ...heading(
      "DATA     /     架空の測定データ",
      "位相差が 180° に近づくほど、音は小さくなる",
    ),
    item(
      "text",
      64,
      163,
      1150,
      43,
      "どちらの音も振幅は 1 Pa。位相差を 30° ずつ変えて、合成音の振幅を比較した。",
      25,
      muted,
    ),
    graph,
    table,
    reference(graph, 95, 613),
    item(
      "text",
      174,
      613,
      510,
      44,
      "平均値と標準偏差（エラーバー）",
      23,
      muted,
    ),
    reference(table, 710, 613),
    item(
      "text",
      785,
      613,
      440,
      44,
      "理論値と測定例（SD は標準偏差）",
      23,
      muted,
    ),
  ]);
  results.section = "検証とまとめ";
  results.notes =
    "測定値はすべて説明用の架空データです。180° の理論値は 0 Pa ですが、測定例には 0.04 Pa が残ります。どんなずれが考えられるでしょうか？";
  return { results, graph, table };
}

export function example(): Deck {
  const live = simulationSlide();
  const { theory, formula } = theorySlide();
  const { results, graph, table } = resultsSlide();
  const end = slide([
    ...heading(
      "DISCUSSION     /     まとめ",
      "逆位相でも、振幅がずれると音は残る",
    ),
    item("text", 64, 214, 510, 54, "耳元での打ち消し", 32, teal, true),
    item(
      "text",
      64,
      288,
      505,
      210,
      "同じ周波数の純音を、逆位相かつ同じ振幅で重ねると音圧はゼロになる。\n\n耳の位置が変わっても、この条件は保てるだろうか？",
      26,
    ),
    item("text", 630, 214, 590, 54, "位相差 180° での計算例", 32, teal, true),
    {
      ...item(
        "text",
        630,
        287,
        585,
        182,
        "const noise = 1.0;    // Pa\nconst control = 0.5;  // Pa\nconst p = Math.abs(noise - control);\nconsole.log(p);       // 0.5 Pa",
        22,
      ),
      language: "javascript",
      highlights: "3",
      font: "monospace",
    },
    button("もう一度シミュレーション　→", live, 64, 554, 490, true),
    item("text", 633, 572, 155, 44, "振り返る", 25, muted),
    reference(formula, 802, 574),
    reference(graph, 948, 574),
    reference(table, 1070, 574),
  ]);
  end.notes =
    "式・図・表の番号を選ぶと該当ページに移動します。再実験では、少しずれた位相差でも音が残ることを確認してください。";
  const entries: [string, Slide][] = [
    ["シミュレーション", live],
    ["打ち消しの条件", theory],
    ["理論値と測定値", results],
    ["まとめと再実験", end],
  ];
  const pages = [coverSlide(), overview(entries), ...entries.map(([, s]) => s)];
  return {
    ...blank(),
    title: "波の干渉とノイズキャンセリング",
    slides: pages.map((s) => ({
      ...s,
      transition: "フェード",
      transitionDuration: 0.35,
    })),
  };
}
