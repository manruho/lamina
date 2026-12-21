import { Heatmap } from "./Heatmap";
import { EditorDialog } from "./EditorDialog";
import { readData } from "./dataSource";
import { Grid3X3, RefreshCw, FileSymlink } from "lucide-react";
import { AxisEditor } from "./AxisEditor";
import { scale, linearFit, validAxis, errorBarProblem } from "./axes";
import { useRef, useState } from "react";
import {
  ChartColumn,
  ChartPie,
  ChartScatter,
  ChartLine,
  ChartArea,
  Table2,
  Check,
  Plus,
  Minus,
  FileUp,
  Download,
} from "lucide-react";
import Papa from "papaparse";
import { type Item } from "./model";
import { download } from "./files";
export const sample =
  "時間,試料 A,試料 B\n0,12,8\n1,20,15\n2,16,19\n3,32,22\n4,43,26\n5,39,35";
const types = ["bar", "line", "area", "scatter", "pie", "heatmap"] as const;
const typeNames = [
  "棒グラフ",
  "折れ線",
  "面グラフ",
  "散布図",
  "円グラフ",
  "ヒートマップ",
];
const waveData = Array.from({ length: 81 }, (_, i) => [
  String(i),
  ...[0, 1, 2].map((j) =>
    String(
      Math.round(
        100 * (j ? 0.76 : 1.33) * Math.sin((i * 7) / 44 + (j - 1) * 0.5),
      ) / 100,
    ),
  ),
]);
export const rowsOf = (value: string) =>
  value
    ? Papa.parse<string[]>(value, { delimiter: ",", skipEmptyLines: false })
        .data
    : [["位置", "合成波", "波 1", "波 2"], ...waveData.map((row) => [...row])];
export const mode = (e: Item) => e.chartType ?? (e.value ? "bar" : "line");
export const seriesColors = (color: string) => [
  color,
  "#12ac99",
  "#f28a42",
  "#8658dd",
  "#ec5182",
  "#2d9fcc",
  "#789142",
];
export function Chart({ e }: { e: Item }) {
  const [header, ...source] = rowsOf(e.value),
    kind = mode(e),
    palette = seriesColors(e.color);
  const paired = !!e.errorBars && kind !== "pie" && kind !== "heatmap";
  const columns = header
    .map((_, i) => i)
    .filter((i) => i > 0 && (!paired || i % 2 === 1));
  const rows =
    kind === "scatter"
      ? source.filter(
          (r) =>
            r[0]?.trim() &&
            Number.isFinite(+r[0]) &&
            (!e.xAxis?.log || +r[0] > 0) &&
            columns.some((col) => {
              const v = r[col];
              return (
                v?.trim() && Number.isFinite(+v) && (!e.yAxis?.log || +v > 0)
              );
            }),
        )
      : source;
  const values = columns.map((col) =>
    rows.map((row) => (row[col]?.trim() ? Number(row[col]) : NaN)),
  );
  const points = values.flat().filter(Number.isFinite);
  if (!points.length || !rows.length) return <div>—</div>;
  if (kind === "heatmap")
    return (
      <Heatmap
        values={values}
        points={points}
        names={columns.map((i) => header[i])}
        rows={rows}
        color={e.color}
      />
    );
  const scatter = kind === "scatter",
    logX = scatter && e.xAxis?.log,
    logY = e.yAxis?.log;
  if (kind !== "pie" && (!validAxis(e.yAxis) || !validAxis(e.xAxis)))
    return <div>—</div>;
  // Error columns affect the domain, never the fitted observations.
  const intervals = paired
    ? values.map((data, j) =>
        data.map((v, i) => {
          const delta = Number(rows[i][columns[j] + 1]);
          if (
            !(delta > 0) ||
            !Number.isFinite(delta) ||
            !Number.isFinite(v) ||
            (logY && v <= 0)
          )
            return;
          const low = v - delta,
            high = v + delta;
          if (!Number.isFinite(low) || !Number.isFinite(high)) return;
          points.push(low, high);
          return { low, high };
        }),
      )
    : [];
  const ys = scale(points, e.yAxis, true, kind === "bar" || kind === "area");
  const y = (v: number) => 315 - ys.at(v) * 270;
  const base = logY ? 315 : Math.max(45, Math.min(315, y(0)));
  const step = 520 / rows.length;
  const xs = rows.map((row) => Number(row[0]));
  const horizontal = scale(xs, e.xAxis);
  const offset =
    scatter &&
    !logX &&
    Math.abs(horizontal.value(0)) >
      100 * (horizontal.value(1) - horizontal.value(0))
      ? horizontal.value(0)
      : 0;
  const shifted = offset
    ? "(x " + (offset > 0 ? "−" : "+") + " " + Math.abs(offset) + ")"
    : "x";
  const x = (i: number) =>
    scatter ? 60 + 520 * horizontal.at(xs[i]) : 60 + step * (i + 0.5);
  const fits =
    scatter && e.regression && !logX && !logY
      ? values.map((v) => linearFit(xs, v))
      : [];
  const logOnly =
    (logX && !xs.some((v) => v > 0)) || (logY && !points.some((v) => v > 0));
  if (kind !== "pie" && logOnly) return <div>正の値がありません</div>;
  const extra = e.yAxis?.title ? 50 : 20;
  const pie = values[0].map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const total = pie.reduce((a, b) => a + b, 0);
  let start = 0;
  const fmt = (v: number) => Number(v.toPrecision(4));
  return (
    <svg
      className="chart"
      viewBox={
        kind === "pie"
          ? "0 0 600 380"
          : [-extra, 0, 630 + extra, 380 + fits.length * 23].join(" ")
      }
      width="100%"
      height="100%"
      fontSize={15}
      fontFamily="sans-serif"
      fill="#4a5a75"
    >
      {kind === "pie" ? (
        pie.map((v, i) => {
          const a = start,
            b = (start += (2 * Math.PI * v) / (total || 1));
          const px = (angle: number) =>
              174 + 138 * Math.cos(angle - Math.PI / 2),
            py = (angle: number) => 190 + 138 * Math.sin(angle - Math.PI / 2);
          const color = palette[i % palette.length];
          return (
            <g key={i}>
              {v === total && v > 0 ? (
                <circle cx="174" cy="190" r="138" fill={color} />
              ) : (
                <path
                  d={[
                    "M174 190L",
                    px(a),
                    py(a),
                    "A138 138 0",
                    b - a > Math.PI ? 1 : 0,
                    1,
                    px(b),
                    py(b),
                    "Z",
                  ].join(" ")}
                  fill={color}
                  stroke="white"
                  strokeWidth="2"
                />
              )}
              <circle cx="360" cy={64 + i * 26} r="6" fill={color} />
              <text x="378" y={69 + i * 26}>
                {rows[i][0]}　{Math.round((100 * v) / (total || 1))}%
              </text>
            </g>
          );
        })
      ) : (
        <>
          {Array.from({ length: 6 }, (_, i) => (
            <g key={i}>
              <path
                d={"M60 " + (45 + 54 * i) + "h520"}
                stroke="#d8e0ee"
                strokeDasharray="4 4"
              />
              <text x="50" y={50 + 54 * i} textAnchor="end">
                {fmt(ys.value(1 - i / 5))}
              </text>
            </g>
          ))}
          <path d={"M60 " + base + "h520"} stroke="#98a7be" />
          {(e.xAxis?.title || offset !== 0) && (
            <text
              textAnchor="middle"
              x="320"
              y="370"
              fontSize={17}
              fontWeight="bold"
            >
              {e.xAxis?.title}
              {offset !== 0 && "　" + shifted}
            </text>
          )}
          {e.yAxis?.title && (
            <text
              textAnchor="middle"
              transform="translate(-28 180) rotate(-90)"
              fontSize={17}
              fontWeight="bold"
            >
              {e.yAxis.title}
            </text>
          )}
          {scatter
            ? Array.from({ length: 6 }, (_, i) => (
                <text key={i} textAnchor="middle" x={60 + 104 * i} y="343">
                  {fmt(horizontal.value(i / 5) - offset)}
                </text>
              ))
            : rows.map(
                (row, i) =>
                  i % Math.ceil(rows.length / 9) === 0 && (
                    <text key={i} textAnchor="middle" x={x(i)} y="343">
                      {row[0]}
                    </text>
                  ),
              )}
          {values.map((data, j) => {
            const c = palette[j % palette.length],
              width = (step * 0.75) / values.length;
            const fit = fits[j];
            const name = header[columns[j]];
            const uncertainty = paired && header[columns[j] + 1]?.trim();
            const intercept = fit ? (offset ? fit.at(offset) : fit.b) : 0;
            const finite = (v: number, i: number) =>
              Number.isFinite(x(i)) && Number.isFinite(y(v));
            const segments: string[] = [];
            const areas: string[] = [];
            let begin = 0;
            data.forEach((v, i) => {
              if (!finite(v, i)) return;
              if (!i || !finite(data[i - 1], i - 1)) {
                begin = i;
                segments.push("M" + x(i) + " " + y(v));
              } else segments[segments.length - 1] += " L" + x(i) + " " + y(v);
              if (kind === "area" && i > begin && !finite(data[i + 1], i + 1))
                areas.push(
                  segments.at(-1) +
                    " L" +
                    x(i) +
                    " " +
                    base +
                    " L" +
                    x(begin) +
                    " " +
                    base +
                    "Z",
                );
            });
            const path = segments.join(" ");
            return (
              <g key={j}>
                <rect
                  x={68 + j * 145}
                  y="9"
                  width={17}
                  height={12}
                  rx="3"
                  fill={c}
                />
                <text x={93 + j * 145} y="20">
                  {name}
                  {uncertainty && " ± " + uncertainty}
                </text>
                {fits.length > 0 && !fit && (
                  <text fill={c} x="60" y={395 + j * 23}>
                    {name}　近似不可
                  </text>
                )}
                {fit && (
                  <text fill={c} x="60" y={395 + j * 23}>
                    {name}　y = {Number(fit.m.toPrecision(7))}
                    {shifted} {intercept < 0 ? "−" : "+"}{" "}
                    {Number(Math.abs(intercept).toPrecision(7))}　R² ={" "}
                    {fit.r2 === undefined ? "—" : fmt(fit.r2)}
                  </text>
                )}
                <svg
                  x={scatter ? 54 : 60}
                  y={scatter ? 39 : 45}
                  width={scatter ? 532 : 520}
                  height={scatter ? 282 : 270}
                  viewBox={scatter ? "54 39 532 282" : "60 45 520 270"}
                  overflow="hidden"
                >
                  {fit && (
                    <line
                      className="regression"
                      x1="60"
                      x2="580"
                      y1={y(fit.at(horizontal.value(0)))}
                      y2={y(fit.at(horizontal.value(1)))}
                      stroke={c}
                      strokeWidth="2"
                      strokeDasharray="8 4"
                    />
                  )}
                  {areas.map((d, i) => (
                    <path
                      className="areaFill"
                      key={i}
                      d={d}
                      fill={c}
                      opacity=".18"
                    />
                  ))}
                  {(kind === "line" || kind === "area") && (
                    <path
                      d={path}
                      fill="none"
                      stroke={c}
                      strokeWidth="3.5"
                      strokeLinejoin="round"
                    />
                  )}
                  {data.map((v, i) =>
                    !finite(v, i) ||
                    (scatter &&
                      (x(i) < 60 ||
                        x(i) > 580 ||
                        y(v) < 45 ||
                        y(v) > 315)) ? null : kind === "bar" ? (
                      <rect
                        key={i}
                        x={x(i) - step * 0.375 + j * width}
                        width={width * 0.9}
                        y={Math.min(base, y(v))}
                        height={Math.abs(base - y(v))}
                        rx="2"
                        fill={c}
                      />
                    ) : (
                      (kind === "scatter" || rows.length <= 25) && (
                        <circle
                          key={i}
                          cx={x(i)}
                          cy={y(v)}
                          r="5"
                          stroke="white"
                          strokeWidth="1.5"
                          fill={c}
                        />
                      )
                    ),
                  )}
                  {intervals[j]?.map((interval, i) => {
                    if (
                      !interval ||
                      !finite(data[i], i) ||
                      x(i) < 60 ||
                      x(i) > 580
                    )
                      return null;
                    const center =
                      kind === "bar"
                        ? x(i) - step * 0.375 + (j + 0.45) * width
                        : x(i);
                    const top = y(interval.high);
                    const bottom =
                      logY && interval.low <= 0 ? Infinity : y(interval.low);
                    if (top > 315 || bottom < 45) return null;
                    const half = kind === "bar" ? Math.min(5, width * 0.36) : 5;
                    const cap = (height: number) =>
                      " M" + (center - half) + " " + height + "h" + half * 2;
                    const bar =
                      "M" +
                      center +
                      " " +
                      Math.max(45, top) +
                      "V" +
                      Math.min(315, bottom);
                    return (
                      <path
                        key={i}
                        className="errorBar"
                        fill="none"
                        stroke={kind === "bar" ? "#243653" : c}
                        strokeWidth="1.8"
                        d={
                          bar +
                          (top >= 45 ? cap(top) : "") +
                          (bottom <= 315 ? cap(bottom) : "")
                        }
                      />
                    );
                  })}
                </svg>
              </g>
            );
          })}
        </>
      )}
    </svg>
  );
}
export function tableCell(e: Item, row: number, col: number) {
  const bold = row === 0 || (!!e.firstColumn && col === 0);
  const fill = bold
    ? (e.tableHeader ?? "#e6efff")
    : e.banded && row % 2 === 0
      ? "#f1f5fa"
      : undefined;
  return { bold, fill };
}
export function DataTable({ rows, e }: { rows: string[][]; e: Item }) {
  const width = rows.reduce((max, r) => Math.max(max, r.length), 1);
  return (
    <table>
      {rows.map((row, i) => (
        <tbody key={i}>
          <tr>
            {Array.from({ length: width }, (_, j) => {
              const { bold, fill } = tableCell(e, i, j);
              return (
                <td
                  key={j}
                  style={{
                    backgroundColor: fill,
                    fontWeight: bold ? 600 : undefined,
                  }}
                >
                  {row[j]}
                </td>
              );
            })}
          </tr>
        </tbody>
      ))}
    </table>
  );
}
export function SwitchType({
  e,
  set,
}: {
  e: Item;
  set: (a: Partial<Item>) => void;
}) {
  return (
    <div className="row">
      {[
        Table2,
        ChartColumn,
        ChartLine,
        ChartArea,
        ChartScatter,
        ChartPie,
        Grid3X3,
      ].map((Icon, i) => (
        <button
          key={i}
          title={i ? typeNames[i - 1] : "表に変換"}
          className={
            (
              i
                ? e.kind === "chart" && mode(e) === types[i - 1]
                : e.kind === "table"
            )
              ? "active"
              : ""
          }
          onClick={() =>
            set({
              kind: i ? "chart" : "table",
              chartType: types[i - 1],
              ...(!validAxis(e.xAxis) && types[i - 1] !== "scatter"
                ? { xAxis: { title: e.xAxis?.title } }
                : {}),
              ...(!validAxis(e.yAxis) &&
              (!i || ["pie", "heatmap"].includes(types[i - 1]))
                ? { yAxis: { title: e.yAxis?.title } }
                : {}),
              value: e.value || Papa.unparse(rowsOf("")),
            })
          }
        >
          <Icon />
        </button>
      ))}
    </div>
  );
}
export function DataEditor({
  changes,
  initial,
  sources,
  apply,
  close,
}: {
  initial: Item;
  changes: (t: Item) => React.ReactNode;
  sources: Map<string, FileSystemFileHandle>;
  apply: (a: Item) => void;
  close: () => void;
}) {
  const [e, set] = useState(initial),
    [error, warn] = useState("");
  const [source, link] = useState(sources.get(initial.id));
  const [busy, wait] = useState(false);
  async function load(file?: File, handle?: FileSystemFileHandle) {
    wait(true);
    try {
      const selected = file ?? (await handle!.getFile());
      if (
        paste(
          await selected.text(),
          undefined,
          selected.name.toLowerCase().split(".").pop(),
        )
      )
        link(handle);
    } catch {
      warn("元データを読み込めません。ファイルを再選択してください。");
    } finally {
      wait(false);
    }
  }
  const input = useRef<HTMLInputElement>(null);
  const [focus, selectCell] = useState([0, 0]);
  const rows = rowsOf(e.value),
    w = rows.reduce((a, v) => Math.max(a, v.length), 1);
  const barProblem =
    e.kind === "chart" && !["pie", "heatmap"].includes(mode(e)) && e.errorBars
      ? errorBarProblem(rows)
      : "";
  const replace = (data: string[][]) => {
    if (data.length > 1000 || data.some((row) => row.length > 50)) {
      warn("上限は 1,000 行 × 50 列です");
      return;
    }
    warn("");
    const value = Papa.unparse(data, { newline: "\n" });
    set({ ...e, chartType: mode(e), value: value || '""' });
    return true;
  };
  const row = Math.min(focus[0], rows.length - 1);
  const col = Math.min(focus[1], w - 1);
  function rearrange(axis: "row" | "col", offset: number) {
    const index = axis === "row" ? row : col;
    const destination = index + (offset || 1);
    function move<T>(values: T[]) {
      const next = values.slice();
      if (offset) next.splice(index, 1);
      next.splice(destination, 0, values[index]);
      return next;
    }
    const next =
      axis === "row"
        ? move(rows)
        : rows.map((r) =>
            move(Array.from({ length: w }, (_, j) => r[j] ?? "")),
          );
    if (replace(next))
      selectCell(axis === "row" ? [destination, col] : [row, destination]);
  }
  function sort(direction: number) {
    const compare = new Intl.Collator("ja", { numeric: true });
    const body = rows.slice(1).sort((a, b) => {
      const left = a[col] ?? "",
        right = b[col] ?? "";
      if (!left.trim() || !right.trim())
        return Number(!left.trim()) - Number(!right.trim());
      const aNumber = Number(left),
        bNumber = Number(right);
      const numericA = Number.isFinite(aNumber),
        numericB = Number.isFinite(bNumber);
      if (numericA !== numericB) return numericA ? -direction : direction;
      return (
        direction *
        (numericA ? aNumber - bNumber : compare.compare(left, right))
      );
    });
    replace([rows[0], ...body]);
  }
  function paste(text: string, at?: [number, number], extension = "") {
    let data: string[][];
    try {
      data = readData(text, extension);
    } catch {
      warn("JSON または LaTeX 表の形式を確認してください");
      return false;
    }
    if (!data.length) {
      warn("データがありません");
      return false;
    }
    if (!at) return replace(data);
    const [i, j] = at;
    const width = data.reduce((w, r) => Math.max(w, r.length), 0);
    data.forEach((r, y) => {
      rows[i + y] ??= [];
      for (let x = 0; x < width; x++) rows[i + y][j + x] = r[x] ?? "";
    });
    replace(rows);
  }
  return (
    <EditorDialog
      title="データの編集"
      className="dataDialog"
      icon={Table2}
      close={close}
      dismissOnBackdrop
    >
      <div className="researchActions sourceBar">
        <SwitchType e={e} set={(a) => set({ ...e, ...a })} />
        <b />
        <small>CSV / TSV / JSON / LaTeX (.tex)</small>
        <input
          ref={input}
          type="file"
          hidden
          accept=".csv,.tsv,.txt,.json,.tex"
          onChange={async (ev) => {
            const f = ev.target.files?.[0];
            ev.target.value = "";
            if (f) await load(f);
          }}
        />
        <button
          title="CSV 読み込み"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <FileUp />
          CSV 読み込み
        </button>
        <button
          title="CSV 保存"
          onClick={() =>
            download(
              new Blob([
                "\ufeff",
                Papa.unparse(rows, {
                  escapeFormulae:
                    /^(?![+-]?(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?$)[=+\-@\t\r]/,
                }),
              ]),
              "data.csv",
            )
          }
        >
          <Download />
          CSV 保存
        </button>
        {"showOpenFilePicker" in window && (
          <button
            disabled={busy}
            onClick={async () => {
              try {
                const [handle] = await window.showOpenFilePicker();
                await load(undefined, handle);
              } catch (err) {
                if ((err as Error).name !== "AbortError")
                  warn("ファイルを選択できませんでした");
              }
            }}
          >
            <FileSymlink />
            元データを連携
          </button>
        )}
        {source && (
          <button disabled={busy} onClick={() => load(undefined, source)}>
            <RefreshCw />
            {source.name} から更新
          </button>
        )}
      </div>
      <div className="dataTools" inert={busy}>
        <span>
          {row + 1} 行 {col + 1} 列
        </span>
        <button
          onClick={() =>
            replace([
              ...rows.slice(0, row),
              Array(w).fill(""),
              ...rows.slice(row),
            ])
          }
        >
          上に行を挿入
        </button>
        <button
          onClick={() =>
            replace(
              rows.map((r) => [
                ...r.slice(0, col),
                ...Array(Math.max(0, col - r.length)).fill(""),
                "",
                ...r.slice(col),
              ]),
            )
          }
        >
          左に列を挿入
        </button>
        <button
          disabled={rows.length < 2}
          onClick={() => replace(rows.filter((_, i) => i !== row))}
        >
          選択行を削除
        </button>
        <button
          disabled={w < 2}
          onClick={() =>
            replace(rows.map((r) => r.filter((_, j) => j !== col)))
          }
        >
          選択列を削除
        </button>
        <button
          disabled={rows.length >= 1000}
          onClick={() => rearrange("row", 0)}
        >
          行を複製
        </button>
        <button disabled={w >= 50} onClick={() => rearrange("col", 0)}>
          列を複製
        </button>
        <button disabled={!row} onClick={() => rearrange("row", -1)}>
          行を上へ
        </button>
        <button
          disabled={row >= rows.length - 1}
          onClick={() => rearrange("row", 1)}
        >
          行を下へ
        </button>
        <button disabled={!col} onClick={() => rearrange("col", -1)}>
          列を左へ
        </button>
        <button disabled={col >= w - 1} onClick={() => rearrange("col", 1)}>
          列を右へ
        </button>
        <button title="見出しを除いて選択列で並べ替え" onClick={() => sort(1)}>
          昇順
        </button>
        <button title="見出しを除いて選択列で並べ替え" onClick={() => sort(-1)}>
          降順
        </button>
        <button
          disabled={rows.length > 50}
          onClick={() => {
            replace(
              Array.from({ length: w }, (_, j) => rows.map((r) => r[j] ?? "")),
            );
            selectCell([col, row]);
          }}
        >
          行列入れ替え
        </button>
      </div>
      {changes(e)}
      <div className="dataBody" inert={busy}>
        <div className="cells">
          <table>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <th>{i + 1}</th>
                  {Array.from({ length: w }, (_, j) => (
                    <td key={j}>
                      <input
                        aria-label={i + 1 + "行 " + (j + 1) + "列"}
                        onFocus={() => selectCell([i, j])}
                        value={r[j] ?? ""}
                        onPaste={(a) => {
                          const text = a.clipboardData.getData("text");
                          if (/[\t\n]/.test(text)) {
                            a.preventDefault();
                            paste(text, [i, j]);
                          }
                        }}
                        onChange={(a) => {
                          r[j] = a.target.value;
                          replace(rows);
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="dataPreview">
          {e.kind === "chart" ? (
            <Chart e={e} />
          ) : (
            <DataTable rows={rows} e={e} />
          )}
        </div>
      </div>
      {e.kind === "table" && (
        <div className="dataTools">
          <label>
            見出しの色{" "}
            <select
              value={e.tableHeader ?? "#e6efff"}
              onChange={(ev) => set({ ...e, tableHeader: ev.target.value })}
            >
              <option value="#e6efff">ブルー</option>
              <option value="#d5f5eb">グリーン</option>
              <option value="#ffe8d4">オレンジ</option>
              <option value="#eee5ff">パープル</option>
              <option value="#e9ebef">グレー</option>
              <option value="#ffffff">ホワイト</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={!!e.firstColumn}
              onChange={(ev) => set({ ...e, firstColumn: ev.target.checked })}
            />
            先頭列を強調
          </label>
          <label>
            <input
              type="checkbox"
              checked={!!e.banded}
              onChange={(ev) => set({ ...e, banded: ev.target.checked })}
            />
            縞模様
          </label>
        </div>
      )}
      {e.kind === "chart" && !["pie", "heatmap"].includes(mode(e)) && (
        <AxisEditor
          e={e}
          scatter={mode(e) === "scatter"}
          barProblem={barProblem}
          set={(a) => set({ ...e, ...a })}
        />
      )}
      <div className="dialogActions">
        <div className="row">
          <button
            title="行を削除"
            disabled={rows.length < 2}
            onClick={() => replace(rows.slice(0, -1))}
          >
            <Minus />
          </button>
          行
          <button
            title="行を追加"
            onClick={() => replace([...rows, Array(w).fill("")])}
          >
            <Plus />
          </button>
          <i />
          <button
            disabled={w < 2}
            title="列を削除"
            onClick={() => replace(rows.map((r) => r.slice(0, w - 1)))}
          >
            <Minus />
          </button>
          列
          <button
            title="列を追加"
            onClick={() =>
              replace(
                rows.map((r) => [...r, ...Array(w + 1 - r.length).fill("")]),
              )
            }
          >
            <Plus />
          </button>
        </div>
        <b />
        {error && <span role="alert">{error}</span>}
        <button onClick={close}>キャンセル</button>
        <button
          className="primary"
          disabled={
            busy || !validAxis(e.xAxis) || !validAxis(e.yAxis) || !!barProblem
          }
          onClick={() => {
            if (source) sources.set(initial.id, source);
            else sources.delete(initial.id);
            apply(e);
          }}
        >
          <Check />
          適用
        </button>
      </div>
    </EditorDialog>
  );
}
