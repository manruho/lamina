import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "type" | "value"> & {
  value: number;
};

export function Slider({ min = 0, max = 100, value, ...props }: Props) {
  const span = Number(max) - Number(min);
  const ratio =
    span > 0 ? Math.min(1, Math.max(0, (value - Number(min)) / span)) : 0;
  return (
    <input
      {...props}
      type="range"
      min={min}
      max={max}
      value={value}
      style={{ backgroundSize: ratio * 100 + "% 5px, 100% 5px" }}
    />
  );
}
