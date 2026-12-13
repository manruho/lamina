import { japaneseFonts, latinFonts, systemFonts } from "./formatting";

function options(faces: Record<string, string>) {
  return Object.entries(faces).map(([key, name]) => (
    <option style={{ fontFamily: key }} key={key} value={key}>
      {name}
    </option>
  ));
}
export function FontOptions() {
  return (
    <>
      <optgroup label="日本語・内蔵">{options(japaneseFonts)}</optgroup>
      <optgroup label="欧文・内蔵">{options(latinFonts)}</optgroup>
      <optgroup label="端末のフォント">{options(systemFonts)}</optgroup>
    </>
  );
}
