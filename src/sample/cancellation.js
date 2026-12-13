// 耳の位置での音圧。時間は波形を観察できる速さに引き伸ばす。
const phase = slider("位相差 (°)", 0, 360, 90, 5);
const r = slider("振幅比", 0, 2, 1, 0.1);
const phi = (phase * Math.PI) / 180;
const amplitude = Math.sqrt(1 + r * r + 2 * r * Math.cos(phi));
const mint = "#52ebc3",
  orange = "#ffad68",
  white = "#ffffff";
background("#102142");
text("A   /   1.0 Pa", 36, 48, mint, 28);
text("B   /   " + r.toFixed(1) + " Pa", 300, 48, orange, 28);
text("A + B   /   " + amplitude.toFixed(2) + " Pa", 638, 48, white, 28);

for (let x = 40; x <= 920; x += 55) line(x, 76, x, 390, "#23385b", 1);
line(40, 144, 920, 144, "#627694");
line(40, 306, 920, 306, "#627694");
const noise = [],
  control = [],
  sum = [];
for (let x = 40; x <= 920; x += 4) {
  const theta = 2 * Math.PI * ((x - 40) / 440 - t / 4);
  const a = Math.sin(theta);
  const b = r * Math.sin(theta + phi);
  noise.push([x, 144 - 28 * a]);
  control.push([x, 144 - 28 * b]);
  sum.push([x, 306 - 28 * (a + b)]);
}
path(noise, mint, 6);
path(control, orange, 4);
path(sum, white, 6);
text("A + B", 40, 472, white, 30);
rect(166, 451, 744, 20, "#31486c");
rect(166, 451, 248 * amplitude, 20, mint);
text("0", 158, 508, white);
text("3 Pa", 860, 508, white);
