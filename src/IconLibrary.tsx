import { useRef, useState } from "react";
import * as Icons from "lucide-react";
import { Dialog } from "./DeckTools";
import { type Item, item, blue } from "./model";
import { actions, jumpPrefix } from "./navigation";

const icons: [string, string, string, Icons.LucideIcon][] = [
  ["研究", "原子", "Atom", Icons.Atom],
  ["研究", "顕微鏡", "Microscope", Icons.Microscope],
  ["研究", "望遠鏡", "Telescope", Icons.Telescope],
  ["研究", "DNA", "Dna", Icons.Dna],
  ["研究", "フラスコ", "FlaskConical", Icons.FlaskConical],
  ["研究", "試験管", "TestTube", Icons.TestTube],
  ["研究", "脳", "Brain", Icons.Brain],
  ["研究", "磁石", "Magnet", Icons.Magnet],
  ["研究", "軌道", "Orbit", Icons.Orbit],
  ["研究", "放射線", "Radiation", Icons.Radiation],
  ["研究", "電卓", "Calculator", Icons.Calculator],
  ["研究", "総和", "Sigma", Icons.Sigma],
  ["データ", "棒グラフ", "ChartColumn", Icons.ChartColumn],
  ["データ", "折れ線グラフ", "ChartLine", Icons.ChartLine],
  ["データ", "円グラフ", "ChartPie", Icons.ChartPie],
  ["データ", "散布図", "ChartScatter", Icons.ChartScatter],
  ["データ", "データベース", "Database", Icons.Database],
  ["データ", "サーバー", "Server", Icons.Server],
  ["データ", "ネットワーク", "Network", Icons.Network],
  ["データ", "プロセッサ", "Cpu", Icons.Cpu],
  ["データ", "モニター", "Monitor", Icons.Monitor],
  ["データ", "スマホ", "Smartphone", Icons.Smartphone],
  ["データ", "クラウド", "Cloud", Icons.Cloud],
  ["データ", "コード", "CodeXml", Icons.CodeXml],
  ["仕事", "チーム", "Users", Icons.Users],
  ["仕事", "人物", "User", Icons.User],
  ["仕事", "会話", "MessageCircle", Icons.MessageCircle],
  ["仕事", "メール", "Mail", Icons.Mail],
  ["仕事", "アイデア", "Lightbulb", Icons.Lightbulb],
  ["仕事", "目標", "Target", Icons.Target],
  ["仕事", "トロフィー", "Trophy", Icons.Trophy],
  ["仕事", "仕事", "Briefcase", Icons.Briefcase],
  ["仕事", "カレンダー", "Calendar", Icons.Calendar],
  ["仕事", "タスク", "ClipboardList", Icons.ClipboardList],
  ["仕事", "発表", "Presentation", Icons.Presentation],
  ["仕事", "本", "BookOpen", Icons.BookOpen],
  ["環境", "地球", "Globe", Icons.Globe],
  ["環境", "場所", "MapPin", Icons.MapPin],
  ["環境", "建物", "Building2", Icons.Building2],
  ["環境", "工場", "Factory", Icons.Factory],
  ["環境", "家", "House", Icons.House],
  ["環境", "葉", "Leaf", Icons.Leaf],
  ["環境", "森林", "Trees", Icons.Trees],
  ["環境", "太陽", "Sun", Icons.Sun],
  ["環境", "水", "Droplets", Icons.Droplets],
  ["環境", "風", "Wind", Icons.Wind],
  ["環境", "電池", "BatteryCharging", Icons.BatteryCharging],
  ["環境", "リサイクル", "Recycle", Icons.Recycle],
  ["記号", "チェック", "CircleCheck", Icons.CircleCheck],
  ["記号", "バツ", "CircleX", Icons.CircleX],
  ["記号", "注意", "TriangleAlert", Icons.TriangleAlert],
  ["記号", "質問", "CircleHelp", Icons.CircleHelp],
  ["記号", "情報", "Info", Icons.Info],
  ["記号", "星", "Star", Icons.Star],
  ["記号", "ハート", "Heart", Icons.Heart],
  ["記号", "旗", "Flag", Icons.Flag],
  ["記号", "時計", "Clock", Icons.Clock],
  ["記号", "鍵", "Lock", Icons.Lock],
  ["記号", "検索", "Search", Icons.Search],
  ["記号", "設定", "Settings", Icons.Settings],
  ["移動", "左", "ArrowLeft", Icons.ArrowLeft],
  ["移動", "右", "ArrowRight", Icons.ArrowRight],
  ["移動", "上", "ArrowUp", Icons.ArrowUp],
  ["移動", "下", "ArrowDown", Icons.ArrowDown],
  ["移動", "左右", "MoveHorizontal", Icons.MoveHorizontal],
  ["移動", "戻る", "Undo2", Icons.Undo2],
  ["移動", "進む", "Redo2", Icons.Redo2],
  ["移動", "更新", "RefreshCw", Icons.RefreshCw],
  ["移動", "再生", "Play", Icons.Play],
  ["移動", "一時停止", "Pause", Icons.Pause],
  ["移動", "前へ", "SkipBack", Icons.SkipBack],
  ["移動", "次へ", "SkipForward", Icons.SkipForward],
];
const categories = Array.from(new Set(icons.map(([category]) => category)));

export function IconLibrary({
  insert,
  close,
}: {
  insert: (t: Item) => void;
  close: () => void;
}) {
  const [category, filter] = useState("");
  const [query, search] = useState("");
  const [color, paint] = useState(blue);
  const [weight, stroke] = useState(2);
  const [size, resize] = useState(96);
  const [link, connect] = useState("");
  const [selected, choose] = useState(icons[0]);
  const [, name, , Symbol] = selected;
  const svg = useRef<SVGSVGElement>(null);
  const matches = icons.filter(
    ([group, label, key]) =>
      (!category || group === category) &&
      (label + " " + key).toLowerCase().includes(query.trim().toLowerCase()),
  );
  function add() {
    const data = new XMLSerializer().serializeToString(svg.current!);
    const value = "data:image/svg+xml;base64," + btoa(data);
    insert({
      ...item("image", 96, 150, size, size, value),
      alt: name,
      link: link || undefined,
    });
  }
  return (
    <Dialog title="アイコン" close={close}>
      <div className="row">
        <input
          type="search"
          placeholder="名前で検索（例：顕微鏡）"
          aria-label="アイコンを検索"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="分類"
          value={category}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">すべての分類</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="iconShelf deckList" style={{ strokeWidth: weight }}>
        {matches.map((entry) => {
          const [, label, key, Icon] = entry;
          return (
            <button
              key={key}
              title={label}
              aria-pressed={entry === selected}
              onClick={() => choose(entry)}
            >
              <Icon strokeWidth={weight} />
              <span>{label}</span>
            </button>
          );
        })}
        {!matches.length && <p>該当するアイコンがありません</p>}
      </div>
      <div className="row">
        <div className="iconSample" style={{ strokeWidth: weight }}>
          <Symbol ref={svg} color={color} strokeWidth={weight} size={size} />
        </div>
        <span>{name}</span>
        <b />
        <label>
          色
          <input
            type="color"
            value={color}
            onChange={(e) => paint(e.target.value)}
          />
        </label>
        <label>
          太さ
          <select value={weight} onChange={(e) => stroke(+e.target.value)}>
            <option value="1">細</option>
            <option value="2">中</option>
            <option value="3">太</option>
          </select>
        </label>
        <label>
          サイズ
          <select value={size} onChange={(e) => resize(+e.target.value)}>
            {[32, 48, 64, 96, 128, 192, 256].map((v) => (
              <option key={v} value={v}>
                {v} px
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="dialogActions">
        <label>
          クリック時の動作
          <select value={link} onChange={(e) => connect(e.target.value)}>
            <option value="">なし</option>
            {Object.entries(actions).map(([key, label]) => (
              <option key={key} value={jumpPrefix + key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <b />
        <button className="primary" onClick={add}>
          挿入
        </button>
      </div>
    </Dialog>
  );
}
