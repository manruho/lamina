import { CodeEditor } from "./CodeEditor";
import { EditorDialog } from "./EditorDialog";
import { useRef, useState } from "react";
import { Braces, Play } from "lucide-react";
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
    <EditorDialog
      title="シミュレーション"
      className="researchDialog simEditor"
      icon={Braces}
      close={close}
    >
      <div className="simWorkspace">
        <div className="simSource">
          <div className="simHeading">
            <strong>JavaScript</strong>
            <select
              aria-label="コード例"
              value=""
              onChange={(ev) =>
                run(examples[ev.target.value as keyof typeof examples])
              }
            >
              <option value="" disabled>
                コード例を開く
              </option>
              {Object.keys(examples).map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </div>
          <CodeEditor
            value={source}
            label="JavaScript コード"
            language="javascript"
            maxLength={32000}
            change={edit}
            run={() => run(source)}
          />
        </div>
        <div className="simPreview">
          <div className="simHeading">
            <strong>プレビュー</strong>
            {source !== scene.source && (
              <span role="status">変更を実行してください</span>
            )}
            <button
              className="dialogButton"
              title="Ctrl / Cmd + Enter"
              aria-label="実行"
              onClick={() => run(source)}
            >
              <Play />
              実行{" "}
              <kbd aria-hidden="true">
                {navigator.platform.startsWith("Mac") ? "⌘" : "Ctrl"} Enter
              </kbd>
            </button>
          </div>
          <SimulationPlayer
            key={revision}
            scene={scene}
            onFrame={(image) => {
              snapshot.current = image;
              setReady(!!image);
            }}
          />
        </div>
      </div>
      <details>
        <summary>描画関数と変数の使い方</summary>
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
        <div className="simReference">
          {[
            "background(色)",
            "circle(x, y, 半径, 色)",
            "rect(x, y, 幅, 高さ, 色)",
            "line(x1, y1, x2, y2, 色, 太さ)",
            "path([[x1,y1], [x2,y2], …], 色, 太さ)",
            "text(文字列, x, y, 色, サイズ)",
            "slider(名前, 最小値, 最大値, 初期値, 刻み幅)",
          ].map((method) => (
            <code key={method}>{method}</code>
          ))}
        </div>
        <p>
          slider
          は毎コマ同じ順で最大3個まで呼び出せます。コードを変更して実行すると初期値に戻ります。ブラウザの
          DOM や通信機能は使えません。
        </p>
      </details>
      <div className="dialogActions">
        <label>
          <input
            type="checkbox"
            checked={autoplay}
            onChange={(ev) => setAutoplay(ev.target.checked)}
          />{" "}
          発表時に自動再生
        </label>
        <b />
        <small>現在のコマを編集画面と書き出しに使用</small>
        <button onClick={close}>キャンセル</button>
        <button
          className="primary"
          disabled={!ready || !source.trim() || source !== scene.source}
          onClick={save}
        >
          {target ? "更新" : "挿入"}
        </button>
      </div>
    </EditorDialog>
  );
}
