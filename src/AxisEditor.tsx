import type { Axis, Item } from "./model";
import { validAxis } from "./axes";
import "./axes.css";
export function AxisEditor({
  e,
  scatter,
  barProblem,
  set,
}: {
  e: Item;
  scatter: boolean;
  barProblem: string;
  set: (p: Partial<Item>) => void;
}) {
  function row(key: "xAxis" | "yAxis") {
    const a = e[key] ?? {},
      label = key === "xAxis" ? "横軸" : "縦軸";
    const update = (patch: Axis) => set({ [key]: { ...a, ...patch } });
    return (
      <div className="axisLine" key={key}>
        <strong>{label}</strong>
        <input
          aria-label={label + "タイトル"}
          value={a.title ?? ""}
          placeholder={key === "xAxis" ? "時間 (s)" : "変位 (mm)"}
          onChange={(ev) => update({ title: ev.target.value })}
        />
        {(key === "yAxis" || scatter) && (
          <>
            {(["min", "max"] as const).map((bound) => {
              const name = bound === "min" ? "最小値" : "最大値";
              return (
                <input
                  type="number"
                  step="any"
                  key={bound}
                  aria-label={label + name}
                  aria-invalid={!validAxis(a)}
                  placeholder={name}
                  value={a[bound] ?? ""}
                  onChange={(ev) =>
                    update({
                      [bound]:
                        ev.target.value === ""
                          ? undefined
                          : ev.target.valueAsNumber,
                    })
                  }
                />
              );
            })}
            <label>
              <input
                type="checkbox"
                aria-label={label + "対数"}
                checked={!!a.log}
                onChange={(ev) => update({ log: ev.target.checked })}
              />
              対数
            </label>
          </>
        )}
      </div>
    );
  }
  return (
    <div className="axisEditor">
      {row("xAxis")}
      {row("yAxis")}
      <div className="axisExtras">
        <label>
          <input
            type="checkbox"
            checked={!!e.errorBars}
            onChange={(ev) => set({ errorBars: ev.target.checked })}
          />
          誤差棒（±）
        </label>
        {scatter && (
          <label>
            <input
              type="checkbox"
              disabled={e.xAxis?.log || e.yAxis?.log}
              checked={!!e.regression && !e.xAxis?.log && !e.yAxis?.log}
              onChange={(ev) => set({ regression: ev.target.checked })}
            />
            線形近似と R²
          </label>
        )}
        {(e.yAxis?.log || (scatter && e.xAxis?.log)) && (
          <small>対数軸は正の値のみ表示</small>
        )}
        {(!validAxis(e.xAxis) || !validAxis(e.yAxis)) && (
          <small role="alert">
            最小値は最大値より小さく、対数軸では両方を正の値にしてください
          </small>
        )}
        <b />
        <button
          onClick={() =>
            set({
              xAxis: undefined,
              yAxis: undefined,
              regression: undefined,
              errorBars: undefined,
            })
          }
        >
          リセット
        </button>
      </div>
      {e.errorBars && (
        <small>
          列の順序は X、測定値 A、誤差 A、測定値 B、誤差 B、… です。誤差には SD
          などの絶対量を入力します。
        </small>
      )}
      {barProblem && <small role="alert">{barProblem}</small>}
    </div>
  );
}
