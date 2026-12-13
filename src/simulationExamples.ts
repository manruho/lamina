export const examples = {
  波の干渉: `// 同じ周波数の正弦波を重ねる
const phase = slider("位相差 (°)", 0, 360, 60, 5);
const frequency = slider("周波数 (Hz)", 0.1, 2, 0.5, 0.1);
const amplitude = slider("振幅比", 0, 2, 1, 0.1);
background("#101e36");
for (let x = 70; x <= 910; x += 70)
  line(x, 48, x, 472, "#253650", 1);

const a = [], b = [], sum = [];
for (let x = 70; x <= 910; x += 4) {
  const theta = 2 * Math.PI * ((x - 70) / 280 - frequency * t);
  const u = 36 * Math.sin(theta);
  const v = 36 * amplitude * Math.sin(theta + phase * Math.PI / 180);
  a.push([x, 100 - u]);
  b.push([x, 230 - v]);
  sum.push([x, 390 - u - v]);
}
for (const y of [100, 230, 390])
  line(70, y, 910, y, "#455878");
path(a, "#60afff", 4);
path(b, "#ffb36b", 4);
path(sum, "#51e3c1", 6);
text("A", 24, 108, "#60afff");
text("B", 24, 238, "#ffb36b");
text("Σ", 24, 398, "#51e3c1");`,

  非線形振り子: `// 角度 θ と角速度 ω を時間積分。ドラッグで放す位置を変更
const L = slider("長さ (m)", 0.5, 2, 1.6, 0.1);
const g = slider("重力 (m/s²)", 1, 20, 9.8, 0.1);
const damping = slider("減衰 (/s)", 0, 1, 0.1, 0.05);
state.theta ??= 1.1;
state.omega ??= 0;
if (pointer.down) {
  state.theta = Math.atan2(pointer.x - 480, pointer.y - 96);
  state.omega = 0;
} else {
  // 半陰的オイラー法
  const h = dt / 16;
  for (let i = 0; i < 16; i++) {
    const accel = -g / L * Math.sin(state.theta) - damping * state.omega;
    state.omega += accel * h;
    state.theta += state.omega * h;
  }
}
const x = 480 + 175 * L * Math.sin(state.theta);
const y = 96 + 175 * L * Math.cos(state.theta);
background("#f6f9ff");
line(480, 96, 480, 456, "#ccd7e7");
line(390, 96, 570, 96, "#243958", 8);
line(480, 96, x, y, "#243958", 4);
circle(480, 96, 9, "#243958");
circle(x, y, 27, "#2165dc");
circle(x - 7, y - 7, 8, "#75b5ff");
text("θ = " + state.theta.toFixed(2) + " rad", 35, 54);
text("ω = " + state.omega.toFixed(2) + " rad/s", 35, 93);`,

  ローレンツ系: `// ローレンツ方程式の軌道を x-z 平面に投影
const rho = slider("ρ", 5, 50, 28, 0.5);
const sigma = slider("σ", 1, 20, 10, 0.5);
const beta = 8 / 3;
state.xyz ??= [1, 1, 1];
state.trail ??= [];
let [x, y, z] = state.xyz;
const n = Math.ceil(dt / 0.002);
for (let i = 0; i < n; i++) {
  const h = dt / n;
  [x, y, z] = [
    x + h * sigma * (y - x),
    y + h * (x * (rho - z) - y),
    z + h * (x * y - beta * z)
  ];
  if (i % 3 === 0)
    state.trail.push([480 + x * 13, 505 - z * 9]);
}
state.xyz = [x, y, z];
state.trail = state.trail.slice(-2500);
background("#0b1930");
if (state.trail.length > 1)
  path(state.trail, "#66d8e1", 2);
circle(480 + x * 13, 505 - z * 9, 7, "#ffb450");
text("x = " + x.toFixed(2), 30, 46, "#a2bada");
text("z = " + z.toFixed(2), 30, 80, "#a2bada");`,

  円運動: `const r = slider("半径", 10, 230, 165);
const x = width / 2 + r * Math.cos(t);
const y = height / 2 + r * Math.sin(t);
background("#f2f6ff");
line(width / 2, height / 2, x, y, "#799bd4", 4);
circle(x, y, 20, "#2055d6");`,
};
