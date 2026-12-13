export function Heatmap({
  rows,
  values,
  names,
  points,
  color,
}: {
  rows: string[][];
  values: number[][];
  names: string[];
  points: number[];
  color: string;
}) {
  const lo = points.reduce((a, b) => Math.min(a, b), Infinity),
    hi = points.reduce((a, b) => Math.max(a, b), -Infinity);
  const w = 500 / values.length,
    h = 314 / rows.length;
  const fontSize = Math.min(15, h * 0.61, w * 0.18);
  return (
    <svg
      className="chart heatmap"
      width="100%"
      height="100%"
      viewBox="0 0 600 380"
      fontFamily="sans-serif"
      fontSize={fontSize}
      textAnchor="middle"
      fill="#273451"
    >
      {rows.map((r, i) => (
        <text
          key={i}
          x="80"
          y={42 + h * (i + 0.5)}
          dominantBaseline="central"
          textAnchor="end"
        >
          {r[0]}
        </text>
      ))}
      {values.map((series, j) => (
        <g key={j} transform={"translate(" + (90 + j * w) + " 0)"}>
          <text x={w / 2} y="28">
            {names[j]}
          </text>
          {series.map((v, i) => {
            if (!Number.isFinite(v)) return null;
            const alpha = hi === lo ? 0.5 : (v - lo) / (hi - lo);
            return (
              <g key={i} transform={"translate(0 " + (42 + i * h) + ")"}>
                <rect
                  width={w}
                  height={h}
                  fill={color}
                  opacity={0.09 + alpha * 0.91}
                  stroke="white"
                  strokeWidth={Math.min(2, h / 10)}
                />
                <text
                  x={w / 2}
                  y={h / 2}
                  dominantBaseline="central"
                  fill={alpha > 0.72 ? "white" : "#102142"}
                >
                  {Number(v.toPrecision(4))}
                </text>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
