export const actions = {
  firstslide: "最初のスライド",
  previousslide: "前のスライド",
  nextslide: "次のスライド",
  lastslide: "最後のスライド",
  lastslideviewed: "直前に表示したスライド",
};
export type Jump = keyof typeof actions;
export const jumpPrefix = "ppaction://hlinkshowjump?jump=";
export function jumpAction(link?: string): Jump | undefined {
  if (!link?.startsWith(jumpPrefix)) return;
  const name = link.slice(jumpPrefix.length);
  if (Object.hasOwn(actions, name)) return name as Jump;
}

export function destination(
  action: Exclude<Jump, "lastslideviewed">,
  current: number,
  length: number,
) {
  switch (action) {
    case "firstslide":
      return 0;
    case "lastslide":
      return length - 1;
    case "previousslide":
      return current - 1;
    case "nextslide":
      return current + 1;
  }
}
