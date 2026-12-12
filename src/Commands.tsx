import { useLayoutEffect, useRef, useState } from "react";
import { Search, CornerDownLeft, X, type LucideIcon } from "lucide-react";
export type Command = {
  label: string;
  icon: LucideIcon;
  run: () => void;
  key?: string;
  disabled?: boolean;
  active?: boolean;
};
export function Commands({
  items,
  at,
  close,
}: {
  items: Command[];
  at?: { x: number; y: number };
  close: () => void;
}) {
  const [text, query] = useState(""),
    [index, pick] = useState(0);
  const list = items.filter(
    (v) =>
      !v.disabled && v.label.toLowerCase().includes(text.trim().toLowerCase()),
  );
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (at) {
      el.style.left =
        Math.max(6, Math.min(at.x, innerWidth - el.offsetWidth - 8)) + "px";
      el.style.top =
        Math.max(6, Math.min(at.y, innerHeight - el.offsetHeight - 8)) + "px";
      el.focus();
    }
  }, []);
  useLayoutEffect(() => {
    ref.current
      ?.querySelector(".highlight")
      ?.scrollIntoView({ block: "nearest" });
  }, [index]);
  function invoke(cmd?: Command) {
    if (!cmd) return;
    close();
    cmd.run();
  }
  return (
    <div
      className={at ? "contextShade" : "overlay commandShade"}
      onPointerDown={(ev) => {
        if (ev.currentTarget === ev.target) close();
      }}
      onContextMenu={(ev) => ev.preventDefault()}
    >
      <div
        ref={ref}
        tabIndex={-1}
        className={"cmdList " + (at ? "popup" : "finder")}
        onKeyDown={(ev) => {
          if (ev.nativeEvent.isComposing) return;
          if (ev.key === "Escape") close();
          else if (ev.key === "Enter") invoke(list[index]);
          else if (["ArrowUp", "ArrowDown"].includes(ev.key) && list.length)
            pick(
              (index + (ev.key === "ArrowDown" ? 1 : -1) + list.length) %
                list.length,
            );
          else return;
          ev.preventDefault();
          ev.stopPropagation();
        }}
      >
        {!at && (
          <label>
            <Search />
            <input
              placeholder="操作を検索"
              autoFocus
              value={text}
              onChange={(ev) => {
                query(ev.target.value);
                pick(0);
              }}
            />
            <button title="閉じる" onClick={close}>
              <X />
            </button>
          </label>
        )}
        <div className="cmdRows">
          {list.map((c, i) => (
            <button
              tabIndex={-1}
              key={c.label}
              onMouseMove={() => {
                if (index !== i) pick(i);
              }}
              className={index === i ? "highlight" : ""}
              onClick={() => invoke(c)}
            >
              <c.icon />
              {c.label}
              <b />
              <small>
                {c.key || (!at && index === i ? <CornerDownLeft /> : null)}
              </small>
            </button>
          ))}
          {!list.length && <small>一致する操作はありません</small>}
        </div>
      </div>
    </div>
  );
}
