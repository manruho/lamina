export const width = 960,
  height = 540;
export type Slider = {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
};
export type FrameRequest = {
  source?: string;
  dt: number;
  t: number;
  pointer: { x: number; y: number; down: boolean };
  values: number[];
};
export type FrameResult =
  { error: string } | { image: ImageBitmap; sliders: Slider[] };
