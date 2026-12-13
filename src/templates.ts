import { item, slide, blue, ink, type Item, type Slide } from "./model";
import { palettes } from "./themes";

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

function research() {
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

function page(name: string, bg: string, ...items: Item[]): Slide {
  return { ...slide(items), name, bg };
}

const type = (font: string, t: Item): Item => ({ ...t, font });
const disk = (x: number, y: number, diameter: number, color: string) =>
  item("ellipse", x, y, diameter, diameter, "", 1, color);
const equation = (y: number, value: string) =>
  item("math", 100, y - 15, 1080, 180, value, 44, blue);

function seminar() {
  const mincho = (t: Item) => type("Shippori Mincho", t);
  const frame = (title: string) => [
    rect(70, 57, 1140, 3, blue),
    mincho(text(76, 82, 1120, title, 46, ink, true)),
    rect(70, 641, 1140, 2, blue),
  ];
  return [
    page(
      "表紙",
      pale,
      rect(90, 68, 1100, 4, blue),
      rect(90, 79, 1100, 1, blue),
      type(
        "Crimson Text",
        centered(90, 125, 1100, "Mathematics Seminar", 35, blue),
      ),
      mincho(centered(70, 225, 1140, "線形代数と幾何", 83)),
      equation(349, "\\langle x,y\\rangle"),
      mincho(centered(90, 550, 1100, "数学専攻　　発表者名", 28)),
      rect(90, 641, 1100, 3, blue),
    ),
    page(
      "定義",
      white,
      ...frame("定義　内積とノルム"),
      text(
        82,
        202,
        1100,
        "実ベクトル空間に内積を入れ、長さを次のように定める。",
        32,
      ),
      rect(80, 307, 1120, 190, pale),
      equation(325, "\\|x\\| = \\sqrt{\\langle x,x\\rangle}"),
      mincho(
        text(82, 545, 1100, "例　ユークリッド空間での標準的な長さ", 29, blue),
      ),
    ),
    page(
      "定理",
      pale,
      ...frame("定理　コーシー・シュワルツの不等式"),
      text(
        80,
        202,
        1100,
        "任意の二つのベクトルについて、次の不等式が成り立つ。",
        32,
      ),
      equation(280, "|\\langle x,y\\rangle| \\leq \\|x\\|\\,\\|y\\|"),
      mincho(
        centered(
          80,
          514,
          1120,
          "等号成立条件は、二つのベクトルが線形従属であること。",
          29,
        ),
      ),
    ),
    page(
      "証明",
      white,
      ...frame("証明　平方完成を用いる"),
      text(
        80,
        190,
        1120,
        "y が零ベクトルなら明らか。以下、y は零ベクトルでないとする。",
        29,
      ),
      equation(
        258,
        "0\\leq\\left\\|x-\\frac{\\langle x,y\\rangle}{\\|y\\|^2}y\\right\\|^2",
      ),
      text(
        80,
        463,
        1110,
        "右辺を展開し、両辺に y のノルムの二乗を掛けて整理する。\n等号は右辺のノルムの中身が零ベクトルになるときに限る。",
        30,
      ),
      rect(1178, 585, 22, 22, blue),
    ),
    page(
      "応用",
      white,
      ...frame("応用　ベクトルのなす角"),
      text(80, 220, 1120, "二つの非零ベクトルについて、角度を定義できる。", 32),
      equation(
        292,
        "\\theta = \\arccos\\frac{\\langle x,y\\rangle}{\\|x\\|\\,\\|y\\|}",
      ),
      mincho(
        text(80, 520, 1120, "問い　複素内積空間ではどうなるか。", 34, blue),
      ),
    ),
  ];
}

function analysis() {
  const tag = (v: string) =>
    type("IBM Plex Mono", text(72, 58, 1100, v, 25, pale));
  const chart = (
    chartType: "bar" | "line",
    value: string,
    axis: string,
  ): Item => ({
    ...item("chart", 92, 176, 706, 436, value, 25, blue),
    chartType,
    xAxis: { title: axis },
    yAxis: { title: "処理時間 (ms)" },
  });
  const result = (name: string, graph: Item, metric: string, label: string) =>
    page(
      name,
      ink,
      tag("BENCHMARK   /   " + name),
      rect(66, 148, 760, 490, white),
      graph,
      type("Inter", text(870, 220, 350, metric, 82, pale, true)),
      text(876, 375, 340, label, 30, white),
      text(876, 581, 332, "架空データ", 21, pale),
    );
  return [
    page(
      "表紙",
      ink,
      tag("DATA   /   PERFORMANCE"),
      ...[1, 3, 2, 4, 7, 5, 8, 10, 7, 9].map((v, i) =>
        rect(760 + i * 46, 610 - v * 49, 30, v * 49, i % 3 === 1 ? pale : blue),
      ),
      type(
        "Barlow Condensed",
        text(68, 172, 690, "BENCHMARK", 119, white, true),
      ),
      type(
        "Zen Kaku Gothic New",
        text(75, 361, 655, "計算性能の比較実験", 47, pale, true),
      ),
      text(76, 574, 620, "所属　／　発表者名", 26, white),
    ),
    page(
      "実験条件",
      ink,
      tag("SETUP   /   実験条件"),
      ...["データセット", "実行環境", "評価指標"].flatMap((v, i) => [
        rect(72, 170 + 153 * i, 1136, 2, blue),
        text(74, 212 + 153 * i, 400, v, 36, pale, true),
        text(
          500,
          218 + 153 * i,
          694,
          [
            "入力サイズと分割方法",
            "計算機の構成と依存ライブラリ",
            "繰り返し回数と集計方法",
          ][i],
          30,
          white,
        ),
      ]),
    ),
    result(
      "手法の比較",
      chart("bar", "手法,時間\n従来法,100\n提案法,65", "手法"),
      "−35%",
      "従来法に対する\n処理時間の短縮率",
    ),
    result(
      "入力規模と性能",
      chart(
        "line",
        "件数,従来法,提案法\n100,10,7\n500,53,34\n1000,100,65",
        "入力件数",
      ),
      "65 ms",
      "入力 1,000 件での\n提案法の処理時間",
    ),
    page(
      "考察",
      ink,
      tag("DISCUSSION   /   考察"),
      text(72, 167, 1120, "性能を左右する要因", 60, white, true),
      ...["観測した傾向", "考えられる原因", "追加検証"].flatMap((v, i) => [
        rect(72 + i * 384, 328, 352, 7, pale),
        text(72 + i * 384, 370, 352, v, 32, pale, true),
        text(
          72 + i * 384,
          457,
          350,
          [
            "入力規模による\n差の変化",
            "処理別の内訳と\n律速箇所",
            "異なる環境での\n再現性",
          ][i],
          28,
          white,
        ),
      ]),
    ),
  ];
}

function fieldwork() {
  const heading = (title: string) => [
    type("DM Serif Text", text(76, 48, 890, "Field notes", 27, blue)),
    type("Shippori Mincho", text(72, 96, 1128, title, 48, ink, true)),
  ];
  const photo = (x: number, y: number, w: number, h: number, label: string) => [
    rect(x, y, w, h, pale),
    centered(x + 10, y + h / 2 - 17, w - 20, label, 23, blue),
  ];
  return [
    page(
      "表紙",
      pale,
      disk(895, 95, 207, "#f5ae57"),
      item("ellipse", 478, 350, 802, 350, "", 1, blue),
      rect(478, 525, 802, 195, blue),
      item("ellipse", 0, 435, 1090, 280, "", 1, ink),
      rect(0, 575, 1090, 145, ink),
      type("DM Serif Text", text(78, 72, 780, "Field notes", 54, blue)),
      type(
        "Shippori Mincho",
        text(72, 176, 802, "森と水の調査記録", 76, ink, true),
      ),
      text(80, 322, 690, "流域の植生と水質の関係", 33),
      text(80, 603, 800, "調査地域　／　所属・氏名", 27, white),
    ),
    page(
      "調査地点",
      white,
      ...heading("調査地と周辺環境"),
      ...photo(75, 218, 653, 415, "調査地の地図"),
      ...["調査地域", "観測期間", "調査地点の選定基準"].flatMap((v, i) => [
        text(785, 222 + i * 141, 420, v, 29, blue, true),
        text(
          785,
          278 + i * 141,
          420,
          ["地形と土地利用", "季節と気象条件", "標高・流量・植生"][i],
          26,
        ),
      ]),
    ),
    page(
      "写真の比較",
      white,
      ...heading("上流と下流の比較"),
      ...[0, 1].flatMap((i) => [
        ...photo(74 + i * 582, 211, 552, 309, i ? "下流の写真" : "上流の写真"),
        text(
          74 + i * 582,
          555,
          550,
          i ? "地点 B　下流域の特徴" : "地点 A　上流域の特徴",
          28,
        ),
      ]),
    ),
    page(
      "観測記録",
      white,
      ...heading("各地点の観測記録"),
      {
        ...item(
          "table",
          75,
          211,
          1130,
          361,
          "地点,気温 (℃),水温 (℃),pH\n上流,19.0,15.2,7.1\n中流,21.0,16.8,7.2\n下流,23.5,18.4,7.0",
          27,
        ),
        tableHeader: pale,
      },
      text(75, 603, 1040, "架空データ　／　測定方法と時刻を記載", 23, blue),
    ),
    page(
      "考察",
      pale,
      ...heading("観測から分かったこと"),
      rect(75, 226, 8, 344, blue),
      text(125, 237, 1040, "地点間で見られた違い", 49, blue, true),
      text(
        128,
        375,
        1000,
        "環境条件の違いから説明できる点\n季節を変えて追加で検証したい点",
        35,
      ),
    ),
  ];
}

function journal() {
  const headline = (v: string) =>
    type("Playfair Display", text(67, 49, 1146, v, 76, ink, true));
  const spread = (name: string, title: string, lead: string, lines: string[]) =>
    page(
      name,
      white,
      headline(title),
      rect(74, 180, 1130, 3, ink),
      type("Shippori Mincho", text(75, 238, 433, lead, 43, blue, true)),
      ...lines.flatMap((line, i) => [
        type(
          "Crimson Text",
          text(573, 241 + i * 115, 72, "0" + (i + 1), 33, blue, true),
        ),
        text(666, 244 + i * 115, 533, line, 29),
        rect(575, 320 + i * 115, 620, 2, pale),
      ]),
    );
  return [
    page(
      "表紙",
      white,
      rect(0, 0, 45, 720, blue),
      type(
        "Playfair Display",
        text(98, 53, 1130, "Journal Club", 119, ink, true),
      ),
      rect(104, 252, 1080, 4, ink),
      type(
        "Shippori Mincho",
        text(104, 306, 1098, "論文のタイトル", 63, ink, true),
      ),
      text(108, 427, 1080, "著者名　／　掲載誌　／　出版年", 30),
      rect(104, 574, 1080, 2, ink),
      text(108, 607, 1000, "論文紹介　　発表者名", 26, blue, true),
      disk(1137, 598, 47, blue),
    ),
    spread("論文の問い", "Question", "この論文は何を\n明らかにしたか", [
      "これまでに分かっていたこと",
      "残されていた課題",
      "著者が立てた仮説",
    ]),
    page(
      "図の読解",
      white,
      headline("Key figure"),
      rect(74, 180, 1130, 3, ink),
      rect(74, 218, 639, 403, pale),
      centered(89, 390, 609, "論文の図を挿入", 28, blue),
      text(768, 216, 448, "図の読み方", 36, ink, true),
      text(
        768,
        313,
        442,
        "軸と凡例の意味\n\n図から読み取れる傾向\n\n著者の解釈",
        28,
      ),
      text(74, 645, 1090, "出典　著者名・年・図番号・DOI", 21, blue),
    ),
    spread("批評", "Critical review", "結論をどこまで\n支持できるか", [
      "データと主張の対応",
      "別の説明の可能性",
      "適用範囲と制約",
    ]),
    page(
      "議論",
      blue,
      type(
        "Playfair Display",
        text(77, 58, 1100, "Discussion", 87, white, true),
      ),
      rect(80, 216, 1118, 3, white),
      type(
        "Shippori Mincho",
        text(
          78,
          294,
          1140,
          "自分たちの研究に応用するとしたら？",
          50,
          white,
          true,
        ),
      ),
      text(81, 542, 1090, "議論したい点と、次に読む論文", 30, white),
    ),
  ];
}

function defense() {
  const header = (chapter: string, title: string) => [
    rect(0, 0, 314, 720, ink),
    type("Source Sans 3", text(47, 62, 250, chapter, 29, pale, true)),
    text(47, 138, 255, title, 43, white, true),
    rect(48, 249, 67, 5, pale),
  ];
  const list = (labels: string[], descriptions: string[]) =>
    labels.flatMap((label, i) => [
      text(392, 83 + 190 * i, 810, label, 37, blue, true),
      text(392, 160 + 190 * i, 802, descriptions[i], 29),
      rect(392, 236 + 190 * i, 802, 3, pale),
    ]);
  return [
    page(
      "表紙",
      white,
      rect(0, 0, 1280, 21, ink),
      ...Array.from({ length: 7 }, (_, i) =>
        rect(538 + 30 * i, 86, 21, 89 - Math.abs(3 - i) * 11, blue),
      ),
      type(
        "Source Sans 3",
        centered(76, 201, 1128, "DOCTORAL DISSERTATION", 27, blue),
      ),
      type(
        "Shippori Mincho",
        centered(50, 275, 1180, "博士学位論文の題目", 71),
      ),
      centered(60, 424, 1160, "研究テーマと副題", 31, blue),
      rect(0, 563, 1280, 157, ink),
      centered(70, 619, 1140, "大学院・専攻　　氏名　　審査日", 27, white),
    ),
    page(
      "研究目的",
      white,
      ...header("01   /   AIM", "研究目的"),
      ...list(
        ["学術的背景", "未解決の問題", "本論文の目的"],
        [
          "研究分野の現状と重要性",
          "先行研究の限界",
          "解決する問いと研究の範囲",
        ],
      ),
    ),
    page(
      "論文構成",
      white,
      ...header("02   /   PLAN", "論文構成"),
      rect(418, 127, 4, 451, blue),
      ...[
        "序論と先行研究",
        "理論的な枠組み",
        "実験と結果",
        "総合考察と結論",
      ].flatMap((v, i) => [
        disk(403, 110 + i * 150, 34, blue),
        text(490, 101 + i * 150, 180, "第 " + (i + 1) + " 章", 34, blue, true),
        text(713, 101 + i * 150, 484, v, 33),
      ]),
    ),
    page(
      "独自性",
      white,
      ...header("03   /   WORK", "独自性"),
      ...list(
        ["理論的貢献", "方法論的貢献", "実証的貢献"],
        [
          "従来の理論を拡張した点",
          "提案した手法と先行手法との差",
          "新たに得られた知見",
        ],
      ),
    ),
    page(
      "研究業績",
      white,
      ...header("04   /   LIST", "研究業績"),
      ...list(
        ["査読付き論文", "国際会議", "その他の発表"],
        [
          "著者名、論文名、掲載誌、巻号、年",
          "著者名、発表題目、会議名、年",
          "発表者名、題目、研究会名、年",
        ],
      ),
    ),
  ];
}

function meeting() {
  const title = (v: string) =>
    type("Zen Maru Gothic", text(76, 59, 1130, v, 55, ink, true));
  const columns = (name: string, labels: string[], details: string[]) =>
    page(
      name,
      white,
      title(name),
      ...labels.flatMap((v, i) => [
        rect(74 + 384 * i, 198, 361, 420, pale),
        disk(105 + 384 * i, 240, 35, blue),
        text(104 + 384 * i, 311, 301, v, 36, ink, true),
        text(104 + 384 * i, 425, 305, details[i], 26),
      ]),
    );
  return [
    page(
      "表紙",
      pale,
      ...[blue, ink, white, blue].map((c, i) =>
        disk(752 + (i % 2) * 221, 139 + Math.floor(i / 2) * 221, 220, c),
      ),
      type("DM Sans", text(72, 86, 675, "Lab meeting", 80, blue, true)),
      type(
        "Zen Maru Gothic",
        text(72, 238, 655, "研究の進捗報告", 71, ink, true),
      ),
      text(76, 402, 639, "今週のテーマ", 34),
      text(76, 581, 639, "研究室名　／　氏名・日付", 27),
    ),
    columns(
      "今週の進捗",
      ["完了", "進行中", "未着手"],
      [
        "完了した作業と\n得られた成果",
        "現在の状況と\n残りの作業",
        "次に着手する\nタスク",
      ],
    ),
    page(
      "実験メモ",
      white,
      title("実験メモ"),
      ...["変更点", "観察結果", "仮説"].flatMap((v, i) => [
        rect(78, 194 + i * 144, 269, 122, pale),
        centered(88, 232 + i * 144, 249, v, 31, blue),
        text(
          402,
          232 + i * 144,
          799,
          ["前回から変更した条件", "予想と異なった点", "次に確かめたいこと"][i],
          30,
        ),
      ]),
    ),
    page(
      "相談事項",
      pale,
      title("相談したいこと"),
      rect(77, 201, 1126, 385, white),
      text(132, 266, 1008, "どの方針で進めるか？", 50, blue, true),
      text(136, 400, 990, "選択肢 A　利点と課題\n選択肢 B　利点と課題", 33),
    ),
    columns(
      "次回までの予定",
      ["優先課題", "担当", "期限"],
      [
        "まず解決する\n課題",
        "担当者と必要な\nサポート",
        "次の報告日と\n成果物",
      ],
    ),
  ];
}

function lightning() {
  const display = (v: string, color: string) =>
    type("Barlow Condensed", text(68, 42, 1140, v, 128, color, true));
  return [
    page(
      "表紙",
      blue,
      display("LIGHTNING TALK", white),
      rect(76, 260, 600, 8, white),
      text(71, 314, 1050, "研究を、3分で。", 96, white, true),
      text(77, 586, 960, "研究テーマ　／　発表者名", 32, white),
      ...[0, 1, 2].map((i) => rect(959 + i * 91, 285 - i * 57, 54, 350, ink)),
    ),
    page(
      "問い",
      white,
      display("WHY?", blue),
      text(72, 294, 1130, "何が問題なのか？", 78, ink, true),
      text(76, 531, 1090, "身近な具体例から研究の動機を説明する", 34),
    ),
    page(
      "アイデア",
      pale,
      display("HOW?", ink),
      text(72, 272, 1110, "解決のアイデアを一言で", 67, blue, true),
      rect(75, 465, 1115, 5, blue),
      text(76, 522, 1090, "従来の方法と何が違うのか", 34),
    ),
    page(
      "成果",
      ink,
      display("RESULT", white),
      type("Inter", text(58, 225, 716, "2.5×", 201, pale, true)),
      text(749, 307, 454, "処理速度の向上", 49, white, true),
      text(753, 434, 452, "従来法との比較", 31, white),
      text(76, 605, 1000, "架空データ　／　比較条件を記載", 25, white),
    ),
    page(
      "連絡先",
      blue,
      display("GET IN TOUCH", white),
      text(72, 291, 1139, "共同研究者を探しています", 61, white, true),
      type("Space Mono", text(74, 509, 1111, "name@example.org", 48, white)),
    ),
  ];
}

export const collections = [
  {
    title: "研究発表",
    palette: 0,
    build: () =>
      research().map((s, i) => ({
        ...s,
        name: [
          "表紙",
          "概要",
          "プロセス",
          "理論",
          "結果",
          "比較",
          "結論",
          "質疑応答",
        ][i],
      })),
  },
  { title: "数学セミナー", palette: 6, build: seminar },
  { title: "データ解析", palette: 7, build: analysis },
  { title: "フィールド調査", palette: 8, build: fieldwork },
  { title: "論文紹介", palette: 9, build: journal },
  { title: "学位審査", palette: 10, build: defense },
  { title: "研究室ミーティング", palette: 11, build: meeting },
  { title: "ライトニングトーク", palette: 2, build: lightning },
];
