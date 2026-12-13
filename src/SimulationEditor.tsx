import { useRef, useState } from "react";
import { Braces, Play, X } from "lucide-react";
import { item, type Item } from "./model";
import { SimulationPlayer, type Snapshot } from "./SimulationPlayer";
import { examples } from "./simulationExamples";

export function SimulationEditor({
  target,
  width,
  close,
  apply,
}: {
  target?: Item;
  width: number;
  close: () => void;
  apply: (item: Item) => void;
}) {
  const [scene, setScene] = useState(
    target?.simulation ?? { source: examples.波の干渉, values: [] },
  );
  const [source, edit] = useState(scene.source);
  const [revision, rerun] = useState(0);
  const [autoplay, setAutoplay] = useState(target?.autoplay ?? true);
  const [ready, setReady] = useState(false);
  const snapshot = useRef<Snapshot | undefined>(undefined);
  function run(code: string) {
    edit(code);
    setReady(false);
    setScene({
      source: code,
      values:
        code === scene.source ? (snapshot.current?.values ?? scene.values) : [],
    });
    rerun(revision + 1);
  }
  function save() {
    const image = snapshot.current;
    if (!image || source !== scene.source) return;
    const w = Math.min(800, width - 100),
      h = (w * 9) / 16;
    apply({
      ...(target ?? item("simulation", (width - w) / 2, (720 - h) / 2, w, h)),
      value: image.canvas.toDataURL(),
      simulation: { source, values: image.values },
      autoplay,
    });
  }
  return (
    <div className="overlay">
      <section
        className="researchDialog simEditor"
        role="dialog"
        aria-label="コードアニメーション・シミュレーション"
      >
        <h3>
          <Braces />
          コードアニメーション・シミュレーション
          <b />
          <button title="閉じる" onClick={close}>
            <X />
          </button>
        </h3>
        <div className="researchActions">
          <label>
            コード例{" "}
            <select
              aria-label="コード例"
              value=""
              onChange={(ev) =>
                run(examples[ev.target.value as keyof typeof examples])
              }
            >
              <option value="" disabled>
                例を読み込む
              </option>
              {Object.keys(examples).map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </label>
          <b />
          {source !== scene.source && <span>変更を実行してください</span>}
          <button
            className="active"
            onClick={() => run(source)}
            title="Ctrl / Cmd + Enter"
          >
            <Play />
            実行
          </button>
        </div>
        <div className="simWorkspace">
          <textarea
            value={source}
            maxLength={32000}
            spellCheck={false}
            wrap="off"
            aria-label="JavaScript コード"
            onChange={(ev) => edit(ev.target.value)}
            onKeyDown={(ev) => {
              if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
                ev.preventDefault();
                run(source);
              }
            }}
          />
          <SimulationPlayer
            key={revision}
            scene={scene}
            onFrame={(image) => {
              snapshot.current = image;
              setReady(!!image);
            }}
          />
        </div>
        <details>
          <summary>JavaScript の書き方・描画関数</summary>
          <p>
            1コマ分の処理を記述します。t は経過秒、dt
            は前のコマからの秒数です。最初の描画と停止中の操作では dt = 0
            です。コマ間で残す変数は state に保存します。
          </p>
          <p>
            左上が原点の 960 × 540（width ×
            height）で、右と下が正方向です。pointer.x、pointer.y、pointer.down
            でマウスやタッチに反応します。
          </p>
          <code>
            background(色)　circle(x, y, 半径, 色)　rect(x, y, 幅, 高さ, 色)
            <br />
            line(x1, y1, x2, y2, 色, 太さ)　path([[x1,y1], [x2,y2], …], 色,
            太さ)
            <br />
            text(文字列, x, y, 色, サイズ)　slider(名前, 最小値, 最大値, 初期値,
            刻み幅)
          </code>
          <p>
            slider
            は毎コマ同じ順で最大3個まで呼び出せます。コードを変更して実行すると初期値に戻ります。ブラウザの
            DOM や通信機能は使えません。
          </p>
        </details>
        <div className="researchActions">
          <label>
            <input
              type="checkbox"
              checked={autoplay}
              onChange={(ev) => setAutoplay(ev.target.checked)}
            />{" "}
            発表時に自動再生
          </label>
          <b />
          <small>編集画面・書き出しには現在のコマを使用</small>
          <button
            className="primary"
            disabled={!ready || !source.trim() || source !== scene.source}
            onClick={save}
          >
            {target ? "更新" : "挿入"}
          </button>
        </div>
      </section>
    </div>
  );
}
