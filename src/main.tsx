import {
  useState,
  useEffect,
  useRef,
  type PointerEvent as PE,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { get, setMany, entries } from "idb-keyval";
import {
  Undo2,
  Redo2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Play,
  Download,
  MousePointer2,
  Type,
  Shapes,
  Image as Picture,
  Sigma,
  Table2,
  Minus,
  Plus,
  ArrowUpRight,
  Square,
  Circle,
  StickyNote,
  Copy,
  Trash2,
  FolderOpen,
  Save,
  FilePlus,
  CheckCheck,
  Maximize,
  X,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ArrowUpToLine,
  ArrowDownToLine,
  Grid2X2,
  SlidersHorizontal,
  HardDrive,
  Monitor,
  FileDown,
  CloudCheck,
  FolderSync,
} from "lucide-react";
import {
  type Deck,
  type Slide,
  type Item,
  type Kind,
  blank,
  example,
  uid,
  layout,
  item,
  slide,
  blue,
  ink,
} from "./model";
import { style, Visual, Render } from "./Visual";
import { pack, download, unpack, powerPoint, valid } from "./files";
import "./style.css";

type Snap = { d: Deck; n: number };
type Link = { handle: FileSystemFileHandle; stamp: number };
const pick: FilePickerOptions = {
  types: [
    { description: "Lamina", accept: { "application/zip": [".lamina"] } },
  ],
};
const savedKey = "lamina:active";
const key = (id: string) => "lamina:deck:" + id;
const clone = (e: Item) => ({ ...e, id: uid() });
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
function App({ initial }: { initial: Deck }) {
  const [snap, update] = useState<Snap>({ d: initial, n: 0 });
  const { d, n } = snap,
    s = d.slides[n],
    W = d.width;
  const [ids, select] = useState<string[]>([]),
    chosen = s.items.filter((e) => ids.includes(e.id)),
    e = chosen.at(-1);
  const [editing, edit] = useState(""),
    [menu, toggle] = useState(""),
    [modal, show] = useState(""),
    [toast, say] = useState("");
  const [saved, status] = useState("保存中"),
    [zoom, magnify] = useState(1),
    [fit, scale] = useState(0.6),
    [grid, showGrid] = useState(false),
    [notes, note] = useState(false),
    [side, panel] = useState(innerWidth > 760);
  const [backup, folder] = useState<FileSystemDirectoryHandle | null>(null);
  const [backupStatus, report] = useState("");
  const [present, play] = useState(false),
    [library, list] = useState<Deck[]>([]),
    [busy, wait] = useState(false);
  const Z = fit * zoom;
  const stage = useRef<HTMLDivElement>(null),
    pic = useRef<HTMLInputElement>(null),
    openInput = useRef<HTMLInputElement>(null),
    link = useRef<Link | null>(null);
  const past = useRef<Snap[]>([]),
    future = useRef<Snap[]>([]),
    copied = useRef<Item[]>([]),
    dragIndex = useRef(-1);
  const last = useRef({ tag: "", time: 0 }),
    drag = useRef<{
      start: Snap;
      x: number;
      y: number;
      mode: string;
      moved: boolean;
      ids: string[];
    } | null>(null);
  function commit(newD: Deck, index = n, tag = "") {
    if (
      !tag ||
      tag !== last.current.tag ||
      Date.now() - last.current.time > 600
    ) {
      past.current.push(snap);
      if (past.current.length > 80) past.current.shift();
    }
    last.current = { tag, time: Date.now() };
    future.current = [];
    update({ d: newD, n: index });
  }
  function clear() {
    select([]);
    edit("");
    toggle("");
  }
  function move(index: number) {
    clear();
    update({ d, n: clamp(index, 0, d.slides.length - 1) });
  }
  function change(a: Partial<Slide>, tag = "") {
    commit(
      { ...d, slides: d.slides.map((v, i) => (i === n ? { ...v, ...a } : v)) },
      n,
      tag,
    );
  }
  function modify(a: Partial<Item>, tag = "") {
    change(
      { items: s.items.map((t) => (ids.includes(t.id) ? { ...t, ...a } : t)) },
      tag,
    );
  }
  function history(back = true) {
    const [from, to] = back ? [past, future] : [future, past];
    const v = from.current.pop();
    if (v) {
      to.current.push(snap);
      update(v);
      clear();
      last.current.tag = "";
    }
  }
  function addSlide(v = slide()) {
    const slides = d.slides.slice();
    slides.splice(n + 1, 0, v);
    commit({ ...d, slides }, n + 1);
    clear();
  }
  function duplicate() {
    addSlide({ ...s, id: uid(), items: s.items.map(clone) });
  }
  function removeSlide() {
    if (d.slides.length === 1) return;
    commit(
      { ...d, slides: d.slides.filter((_, i) => i !== n) },
      Math.min(n, d.slides.length - 2),
    );
    clear();
  }
  function add(...items: Item[]) {
    change({ items: [...s.items, ...items] });
    select(items.map((t) => t.id));
    toggle("");
    edit("");
  }
  function paste(items: Item[]) {
    if (items.length)
      add(...items.map((t) => ({ ...clone(t), x: t.x + 25, y: t.y + 25 })));
  }
  function remove() {
    change({ items: s.items.filter((t) => !ids.includes(t.id)) });
    clear();
  }
  function insert(k: Kind, value = "") {
    const [w, h] =
      k === "text"
        ? [480, 80]
        : k === "math"
          ? [640, 140]
          : k === "table" || k === "chart"
            ? [530, 320]
            : k === "arrow" || k === "line"
              ? [380, 30]
              : [280, 200];
    const obj = item(
      k,
      (W - w) / 2,
      (720 - h) / 2,
      w,
      h,
      value,
      k === "table" ? 26 : 40,
      ["text", "math", "table"].includes(k) ? ink : blue,
    );
    add(obj);
    if (["table", "math"].includes(k)) panel(true);
    if (k === "text") edit(obj.id);
  }
  function newDeck(v: Deck, l: Link | null = null) {
    folder(null);
    link.current = l;
    past.current = [];
    future.current = [];
    clear();
    show("");
    magnify(1);
    update({ d: v, n: 0 });
  }
  async function load(file: File, handle?: FileSystemFileHandle) {
    try {
      newDeck(
        await unpack(file),
        handle ? { handle, stamp: file.lastModified } : null,
      );
    } catch {
      say("ファイルを読み込めません。形式を確認してください。");
    }
  }
  function problem(err: unknown) {
    if ((err as Error)?.name !== "AbortError") {
      console.error(err);
      say("処理に失敗しました。保存場所やアクセス権をご確認ください。");
    }
  }
  async function open() {
    if (!("showOpenFilePicker" in window)) return openInput.current?.click();
    try {
      const [handle] = await window.showOpenFilePicker(pick);
      await load(await handle.getFile(), handle);
    } catch (err) {
      problem(err);
    }
  }
  async function save(as = false) {
    const name =
      (d.title || "Lamina").replace(/[\\/:*?"<>|]/g, "_") + ".lamina";
    if (!("showSaveFilePicker" in window)) return download(pack(d), name);
    try {
      const prev = as ? null : link.current;
      if (prev && (await prev.handle.getFile()).lastModified !== prev.stamp) {
        show("conflict");
        return;
      }
      const handle =
        prev?.handle ??
        (await window.showSaveFilePicker({ ...pick, suggestedName: name }));
      const stream = await handle.createWritable();
      await stream.write(pack(d));
      await stream.close();
      link.current = { handle, stamp: (await handle.getFile()).lastModified };
      say("ファイルに保存しました");
    } catch (err) {
      problem(err);
    }
  }
  async function recent() {
    try {
      list(
        (await entries())
          .filter(([k]) => String(k).startsWith("lamina:deck:"))
          .map(([, v]) => v)
          .filter(valid),
      );
      show("library");
    } catch {
      say("履歴を読み込めません");
    }
  }
  async function enableBackup() {
    try {
      const dir = await window.showDirectoryPicker({ mode: "readwrite" });
      folder(dir);
      show("");
    } catch (err) {
      problem(err);
    }
  }
  useEffect(() => {
    if (!backup) return;
    report("バックアップ待機中");
    const timer = setTimeout(async () => {
      try {
        const name =
          d.title.replace(/[\\/:*?"<>|]/g, "_").slice(0, 60) +
          "-" +
          new Date().toISOString().replaceAll(":", "-") +
          "-" +
          uid().slice(0, 6) +
          ".lamina";
        const file = await backup.getFileHandle(name, { create: true });
        const stream = await file.createWritable();
        await stream.write(pack(d));
        await stream.close();
        report("バックアップ済み");
      } catch {
        report("バックアップ失敗");
        say("バックアップに失敗しました。保存先をご確認ください。");
      }
    }, 10000);
    return () => clearTimeout(timer);
  }, [backup, d]);
  function picture(file?: File) {
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp|gif|svg\+xml)$/.test(file.type))
      return say("PNG、JPEG、WebP、GIF、SVG を選んでください");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const f = Math.min(720 / img.width, 480 / img.height),
          w = img.width * f,
          h = img.height * f;
        add(item("image", (W - w) / 2, (720 - h) / 2, w, h, img.src));
      };
      img.onerror = () => say("画像を読み込めません");
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }
  useEffect(() => {
    let active = true;
    status("保存中");
    setMany([
      [key(d.id), d],
      [savedKey, d.id],
    ]).then(
      () => {
        if (active) status("保存済み");
      },
      () => {
        if (active) status("自動保存失敗");
      },
    );
    return () => {
      active = false;
    };
  }, [d]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => say(""), 3800);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    const ro = new ResizeObserver(([{ contentRect: r }]) =>
      scale(Math.max(0.05, Math.min(r.width / W, r.height / 720))),
    );
    ro.observe(stage.current!);
    return () => ro.disconnect();
  }, [W]);
  useEffect(() => {
    function close(ev: Event) {
      if (!(ev.target as Element).closest(".dropdown")) toggle("");
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  function start() {
    clear();
    play(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
  function stop() {
    play(false);
    if (document.fullscreenElement) document.exitFullscreen();
  }
  useEffect(() => {
    const resize = () => {
      if (!document.fullscreenElement) play(false);
    };
    document.addEventListener("fullscreenchange", resize);
    return () => document.removeEventListener("fullscreenchange", resize);
  }, []);
  useEffect(() => {
    function keyboard(ev: KeyboardEvent) {
      if (ev.isComposing || busy) return;
      const k = ev.key.toLowerCase(),
        cmd = ev.metaKey || ev.ctrlKey;
      if (modal) {
        if (k === "escape") show("");
        return;
      }
      if (present) {
        if (k === "escape") stop();
        if (["arrowdown", "arrowright", " ", "enter", "pagedown"].includes(k))
          move(n + 1);
        if (["arrowup", "arrowleft", "pageup"].includes(k)) move(n - 1);
        ev.preventDefault();
        return;
      }
      if (cmd && k === "s") {
        ev.preventDefault();
        save(ev.shiftKey);
        return;
      }
      if (k === "escape") {
        clear();
        (document.activeElement as HTMLElement)?.blur();
        return;
      }
      if ((ev.target as Element).closest("input,textarea,select")) return;
      if (cmd) {
        if (k === "z") history(!ev.shiftKey);
        else if (k === "y") history(false);
        else if (k === "o") open();
        else if (k === "a") select(s.items.map((a) => a.id));
        else if (k === "m") addSlide();
        else if (k === "d") e ? paste(chosen) : duplicate();
        else if (k === "c" && e) copied.current = chosen;
        else if (k === "v" && copied.current.length) paste(copied.current);
        else return;
      } else if (k === "delete" || k === "backspace")
        e ? remove() : removeSlide();
      else if (k === "f5") start();
      else if (k.startsWith("arrow")) {
        const step = ev.shiftKey ? 10 : 1;
        const x = k === "arrowleft" ? -step : k === "arrowright" ? step : 0,
          y = k === "arrowup" ? -step : k === "arrowdown" ? step : 0;
        if (e)
          change(
            {
              items: s.items.map((v) =>
                ids.includes(v.id) ? { ...v, x: v.x + x, y: v.y + y } : v,
              ),
            },
            "move",
          );
        else move(n + Math.sign(x + y));
      } else return;
      ev.preventDefault();
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  });
  function begin(ev: PE, t: Item, mode = "") {
    if (editing === t.id || ev.button !== 0) return;
    ev.stopPropagation();
    edit("");
    const selected = ids.includes(t.id);
    const group = ev.shiftKey
      ? selected
        ? ids.filter((id) => id !== t.id)
        : [...ids, t.id]
      : selected
        ? ids
        : [t.id];
    select(group);
    ev.currentTarget.setPointerCapture(ev.pointerId);
    drag.current = {
      start: snap,
      x: ev.clientX,
      y: ev.clientY,
      mode,
      moved: false,
      ids: group,
    };
  }
  function moving(ev: PE) {
    const a = drag.current;
    if (!a || !ev.buttons) return;
    const dx = (ev.clientX - a.x) / Z,
      dy = (ev.clientY - a.y) / Z;
    if (!a.moved) {
      if (Math.hypot(dx, dy) < 3) return;
      past.current.push(a.start);
      if (past.current.length > 80) past.current.shift();
      future.current = [];
      a.moved = true;
    }
    const round = (v: number) =>
      grid ? Math.round(v / 20) * 20 : Math.round(v);
    const items = a.start.d.slides[n].items.map((t) => {
      if (!a.ids.includes(t.id)) return t;
      if (!a.mode) return { ...t, x: round(t.x + dx), y: round(t.y + dy) };
      const left = a.mode.includes("l"),
        top = a.mode.includes("t");
      const w = Math.max(16, round(t.w + (left ? -dx : dx))),
        h = Math.max(8, round(t.h + (top ? -dy : dy)));
      return {
        ...t,
        w,
        h,
        x: left ? t.x + t.w - w : t.x,
        y: top ? t.y + t.h - h : t.y,
      };
    });
    update({
      n,
      d: {
        ...d,
        slides: d.slides.map((v, i) => (i === n ? { ...v, items } : v)),
      },
    });
  }
  function drop(id: string, button: ReactNode, children: ReactNode, cls = "") {
    return (
      <div className={"dropdown " + cls}>
        <button
          className={menu === id ? "active" : ""}
          onClick={() => toggle(menu === id ? "" : id)}
        >
          {button}
          <ChevronDown size={13} />
        </button>
        {menu === id && (
          <div className="menu" onClick={() => toggle("")}>
            {children}
          </div>
        )}
      </div>
    );
  }
  function action(name: string, ico: ReactNode, fn: () => unknown, keys = "") {
    return (
      <button onClick={fn}>
        {ico}
        {name}
        <small>{keys}</small>
      </button>
    );
  }
  function color(v: string, fn: (c: string) => void) {
    return (
      <label className="color">
        <input type="color" value={v} onChange={(a) => fn(a.target.value)} />
        {v.toUpperCase()}
        <ChevronDown size={14} />
      </label>
    );
  }
  function num(prop: "x" | "y" | "w" | "h" | "angle" | "size", label: string) {
    return (
      <label className="num">
        {label}
        <input
          type="number"
          value={Math.round(e![prop])}
          onChange={(a) =>
            modify(
              {
                [prop]: Math.max(
                  ["size", "w", "h"].includes(prop) ? 1 : -5000,
                  +a.target.value,
                ),
              },
              prop,
            )
          }
        />
      </label>
    );
  }
  async function ppt() {
    wait(true);
    try {
      await powerPoint(d);
    } catch (err) {
      problem(err);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <input
        hidden
        ref={openInput}
        type="file"
        accept=".lamina"
        onChange={(a) => {
          const f = a.target.files?.[0];
          if (f) load(f);
          a.target.value = "";
        }}
      />
      <input
        hidden
        ref={pic}
        type="file"
        accept="image/*"
        onChange={(a) => {
          picture(a.target.files?.[0]);
          a.target.value = "";
        }}
      />
      <main>
        <header>
          <div className="brand">
            <img width={33} src="./logo.svg" />
            Lamina
          </div>
          <i />
          {drop(
            "files",
            "ファイル",
            <>
              {action("新規作成", <FilePlus />, () => newDeck(blank()))}
              {action("開く", <FolderOpen />, open, "Ctrl O")}
              {action("この端末の資料", <HardDrive />, recent)}
              <hr />
              {action("保存", <Save />, () => save(), "Ctrl S")}
              {action(
                "名前を付けて保存",
                <Copy />,
                () => save(true),
                "Ctrl Shift S",
              )}
              {action("同期フォルダを使う", <FolderSync />, () => show("sync"))}
              <hr />
              {action("サンプルを開く", <Monitor />, () => newDeck(example()))}
            </>,
          )}
          <input
            aria-label="資料名"
            className="title"
            style={{
              width: Math.min(380, Math.max(110, d.title.length * 15 + 24)),
            }}
            value={d.title}
            onChange={(a) =>
              commit({ ...d, title: a.target.value }, n, "title")
            }
          />
          <button
            title="ブラウザ内の資料"
            className={"saved " + (saved.includes("失敗") ? "error" : "")}
            onClick={recent}
          >
            <CheckCheck />
            {saved}
          </button>
          <b />
          {backup && (
            <button title={backupStatus} onClick={() => show("sync")}>
              <CloudCheck />
              {backupStatus}
            </button>
          )}
          {drop(
            "export",
            <>
              <Download />
              <span>書き出し</span>
            </>,
            <>
              {action("Lamina ファイル", <Save />, () =>
                download(pack(d), d.title + ".lamina"),
              )}
              {action("PDF / 印刷", <FileDown />, () => window.print())}
              {action("PowerPoint（画像）", <Monitor />, ppt)}
            </>,
            "export",
          )}
          <button className="primary" onClick={start}>
            <Play size={16} fill="currentColor" />
            発表
          </button>
        </header>
        <nav>
          <button
            title="元に戻す"
            disabled={!past.current.length}
            onClick={() => history()}
          >
            <Undo2 />
          </button>
          <button
            title="やり直す"
            disabled={!future.current.length}
            onClick={() => history(false)}
          >
            <Redo2 />
          </button>
          <i />
          <button className="active" title="選択" onClick={clear}>
            <MousePointer2 fill="currentColor" />
          </button>
          <i />
          <button onClick={() => insert("text", "テキスト")}>
            <Type />
            テキスト
          </button>
          {drop(
            "shape",
            <>
              <Shapes />
              図形
            </>,
            <>
              {action("四角形", <Square />, () => insert("rect"))}
              {action("楕円", <Circle />, () => insert("ellipse"))}
              {action("直線", <Minus />, () => insert("line"))}
              {action("矢印", <ArrowUpRight />, () => insert("arrow"))}
            </>,
          )}
          <button onClick={() => pic.current?.click()}>
            <Picture />
            画像
          </button>
          <button onClick={() => insert("math", "E = mc^2")}>
            <Sigma />
            数式
          </button>
          <button
            onClick={() =>
              insert("table", "項目,測定値,理論値\nA,1.02,1.00\nB,2.01,2.00")
            }
          >
            <Table2 />表
          </button>
          <b />
          <button
            title="グリッドと吸着"
            className={grid ? "active" : ""}
            onClick={() => showGrid(!grid)}
          >
            <Grid2X2 />
          </button>
          <button
            title="プロパティ"
            className={side ? "active" : ""}
            onClick={() => panel(!side)}
          >
            <SlidersHorizontal />
          </button>
        </nav>
        <div className="workspace">
          <aside className="slides">
            <h3>
              スライド <small>{d.slides.length}</small>
              <b />
              <button title="スライドを追加" onClick={() => addSlide()}>
                <Plus />
              </button>
            </h3>
            <div className="thumbs">
              {d.slides.map((v, j) => (
                <button
                  key={v.id}
                  ref={(el) => {
                    if (el && j === n) el.scrollIntoView({ block: "nearest" });
                  }}
                  draggable
                  onDragStart={() => (dragIndex.current = j)}
                  onDragOver={(a) => a.preventDefault()}
                  onDrop={() => {
                    const slides = d.slides.slice();
                    if (dragIndex.current < 0) return;
                    slides.splice(j, 0, ...slides.splice(dragIndex.current, 1));
                    dragIndex.current = -1;
                    commit({ ...d, slides }, j);
                    clear();
                  }}
                  className={"thumb " + (j === n ? "current" : "")}
                  onClick={() => move(j)}
                >
                  <span>{j + 1}</span>
                  <div
                    className="mini"
                    style={{ aspectRatio: W + "/720", background: v.bg }}
                  >
                    <div
                      className="paper"
                      style={{
                        width: W,
                        transform: "scale(calc(100cqw / " + W + "px))",
                      }}
                    >
                      <Render s={v} />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </aside>
          <section className="center">
            <div
              className="stage"
              ref={stage}
              onPointerDown={clear}
              onPointerMove={moving}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onDragOver={(a) => a.preventDefault()}
              onDrop={(a) => {
                a.preventDefault();
                const f = a.dataTransfer.files[0];
                if (f) f.name.endsWith(".lamina") ? load(f) : picture(f);
              }}
            >
              <div className="sheet" style={{ width: W * Z, height: 720 * Z }}>
                <div
                  className={"paper " + (grid ? "grid" : "")}
                  style={{
                    backgroundColor: s.bg,
                    width: W,
                    transform: "scale(" + Z + ")",
                  }}
                >
                  {s.items.map((t) => (
                    <div
                      key={t.id}
                      className={
                        "element " + (ids.includes(t.id) ? "selected" : "")
                      }
                      style={
                        { ...style(t), "--unit": 1 / Z } as React.CSSProperties
                      }
                      onPointerDown={(ev) => begin(ev, t)}
                      onDoubleClick={() => {
                        if (t.kind === "text") edit(t.id);
                        else panel(true);
                      }}
                    >
                      {editing === t.id ? (
                        <textarea
                          autoFocus
                          onFocus={(a) => a.target.select()}
                          onPointerDown={(a) => a.stopPropagation()}
                          onBlur={() => edit("")}
                          value={t.value}
                          onChange={(a) =>
                            modify({ value: a.target.value }, t.id)
                          }
                        />
                      ) : (
                        <Visual e={t} />
                      )}
                      {ids.includes(t.id) &&
                        ids.length === 1 &&
                        ["tl", "tr", "bl", "br"].map((m) => (
                          <div
                            key={m}
                            className={"handle " + m}
                            onPointerDown={(ev) => begin(ev, t, m)}
                          />
                        ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {notes && (
              <textarea
                className="notes"
                placeholder="発表者ノートを入力…"
                value={s.notes}
                onChange={(a) => change({ notes: a.target.value }, "note")}
              />
            )}
          </section>
          {side && (
            <aside className="props">
              <h3>
                {e ? "オブジェクト" : "スライド設定"}
                <b />
                <button title="閉じる" onClick={() => panel(false)}>
                  <X size={16} />
                </button>
              </h3>
              {!e ? (
                <>
                  <article>
                    <label>サイズ</label>
                    <select
                      value={W}
                      onChange={(a) => {
                        const width = +a.target.value,
                          r = width / W;
                        commit({
                          ...d,
                          width,
                          slides: d.slides.map((v) => ({
                            ...v,
                            items: v.items.map((t) => ({
                              ...t,
                              w: t.w * r,
                              x: t.x * r,
                              size: t.size * r,
                            })),
                          })),
                        });
                      }}
                    >
                      <option value="1280">ワイド（16:9）</option>
                      <option value="960">標準（4:3）</option>
                    </select>
                    <label>背景色</label>
                    {color(s.bg, (bg) => change({ bg }, "bg"))}
                    <div className="palette">
                      {[
                        "#ffffff",
                        "#f1f4f9",
                        "#e4eeff",
                        "#fff4dc",
                        "#dcf6ed",
                        "#182643",
                      ].map((bg) => (
                        <button
                          key={bg}
                          title={bg}
                          style={{ background: bg }}
                          className={s.bg === bg ? "picked" : ""}
                          onClick={() => change({ bg })}
                        />
                      ))}
                    </div>
                  </article>
                  <article>
                    <label>レイアウト</label>
                    <div className="layouts">
                      {[
                        "白紙",
                        "表紙",
                        "タイトルと本文",
                        "2列",
                        "タイトルのみ",
                        "セクション",
                      ].map((name, j) => (
                        <button
                          title={name + " を新規追加"}
                          key={j}
                          onClick={() => addSlide(slide(layout(j, W)))}
                        >
                          <div className={"layout l" + j}>
                            <div />
                            <span />
                            <span />
                          </div>
                        </button>
                      ))}
                    </div>
                    <small>選んだレイアウトで新規追加</small>
                  </article>
                  <article>
                    <label>画面切り替え</label>
                    <select
                      value={s.transition}
                      onChange={(a) => change({ transition: a.target.value })}
                    >
                      {["なし", "フェード", "スライド"].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </article>
                  <article>
                    <button onClick={duplicate}>
                      <Copy />
                      スライドを複製
                    </button>
                    <button
                      disabled={d.slides.length === 1}
                      onClick={removeSlide}
                    >
                      <Trash2 />
                      スライドを削除
                    </button>
                  </article>
                </>
              ) : (
                <>
                  {ids.length === 1 &&
                    ["text", "table", "math"].includes(e.kind) && (
                      <article>
                        <label>
                          {e.kind === "math"
                            ? "LaTeX"
                            : e.kind === "table"
                              ? "表（カンマ区切り）"
                              : "テキスト"}
                        </label>
                        <textarea
                          key={e.id}
                          value={e.value}
                          onChange={(a) =>
                            modify({ value: a.target.value }, e.id)
                          }
                        />
                        {e.kind === "text" && (
                          <select
                            value={e.font}
                            onChange={(a) => modify({ font: a.target.value })}
                          >
                            <option value="sans-serif">ゴシック</option>
                            <option value="serif">明朝</option>
                            <option value="monospace">等幅</option>
                          </select>
                        )}
                        {num("size", "文字サイズ")}
                        {e.kind === "text" && (
                          <div className="row">
                            <button
                              className={e.bold ? "active" : ""}
                              onClick={() => modify({ bold: !e.bold })}
                            >
                              <Bold />
                            </button>
                            {(["left", "center", "right"] as const).map(
                              (align, i) => (
                                <button
                                  key={align}
                                  className={e.align === align ? "active" : ""}
                                  onClick={() => modify({ align })}
                                >
                                  {
                                    [
                                      <AlignLeft />,
                                      <AlignCenter />,
                                      <AlignRight />,
                                    ][i]
                                  }
                                </button>
                              ),
                            )}
                          </div>
                        )}
                      </article>
                    )}
                  <article>
                    {!["image", "wave"].includes(e.kind) && (
                      <>
                        <label>カラー</label>
                        {color(e.color, (color) => modify({ color }, "color"))}
                      </>
                    )}
                    {ids.length === 1 && (
                      <>
                        <label>位置とサイズ</label>
                        <div className="pairs">
                          {num("x", "X")}
                          {num("y", "Y")}
                          {num("w", "幅")}
                          {num("h", "高さ")}
                        </div>
                        {num("angle", "回転 °")}
                      </>
                    )}
                  </article>
                  <article>
                    <button
                      onClick={() =>
                        change({
                          items: [
                            ...s.items.filter((t) => !ids.includes(t.id)),
                            ...chosen,
                          ],
                        })
                      }
                    >
                      <ArrowUpToLine />
                      最前面へ
                    </button>
                    <button
                      onClick={() =>
                        change({
                          items: [
                            ...chosen,
                            ...s.items.filter((t) => !ids.includes(t.id)),
                          ],
                        })
                      }
                    >
                      <ArrowDownToLine />
                      最背面へ
                    </button>
                    <button onClick={() => paste(chosen)}>
                      <Copy />
                      複製
                    </button>
                    <button onClick={remove}>
                      <Trash2 />
                      削除
                    </button>
                  </article>
                </>
              )}
            </aside>
          )}
        </div>
        <footer>
          <span>
            スライド {n + 1} / {d.slides.length}
          </span>
          <i />
          <button
            className={notes ? "active" : ""}
            onClick={() => note(!notes)}
          >
            <StickyNote size={16} />
            ノート
          </button>
          <b />
          <button
            title="縮小"
            onClick={() => magnify(Math.max(0.4, zoom - 0.1))}
          >
            <Minus size={16} />
          </button>
          <input
            type="range"
            min=".4"
            max="2"
            step=".05"
            value={zoom}
            onChange={(a) => magnify(+a.target.value)}
          />
          <button title="拡大" onClick={() => magnify(Math.min(2, zoom + 0.1))}>
            <Plus size={16} />
          </button>
          <button title="等倍に戻す" onClick={() => magnify(1)}>
            {Math.round(zoom * 100)}%
          </button>
          <button title="画面に合わせる" onClick={() => magnify(1)}>
            <Maximize size={16} />
          </button>
        </footer>
      </main>
      {present && (
        <div className="present" onClick={() => move(n + 1)}>
          <div
            style={{
              width: "min(100vw, " + W / 7.2 + "vh)",
              aspectRatio: W + "/720",
              containerType: "inline-size",
            }}
          >
            <div
              className="paper"
              style={{
                width: W,
                background: s.bg,
                transform: "scale(calc(100cqw / " + W + "px))",
              }}
            >
              <div
                key={s.id}
                className={
                  s.transition === "なし"
                    ? ""
                    : s.transition === "フェード"
                      ? "fade"
                      : "slide"
                }
              >
                <Render s={s} />
              </div>
            </div>
          </div>
          <div className="controls" onClick={(a) => a.stopPropagation()}>
            <button onClick={() => move(n - 1)}>
              <ChevronLeft />
            </button>
            {n + 1} / {d.slides.length}
            <button onClick={() => move(n + 1)}>
              <ChevronRight />
            </button>
            <button onClick={stop}>
              <X />
            </button>
          </div>
        </div>
      )}
      <style>{"@page{size:" + W + "px 720px;margin:0}"}</style>
      <div className="print">
        {d.slides.map((v) => (
          <div
            key={v.id}
            className="paper"
            style={{ width: W, background: v.bg }}
          >
            <Render s={v} />
          </div>
        ))}
      </div>
      {(modal || busy) && (
        <div className="overlay" onClick={() => show("")}>
          <section onClick={(a) => a.stopPropagation()}>
            {!busy && (
              <button style={{ float: "right" }} onClick={() => show("")}>
                <X />
              </button>
            )}
            {busy ? (
              "PowerPoint を作成中…"
            ) : modal === "library" ? (
              <>
                <h3>この端末の資料</h3>
                {library.map((v) => (
                  <button key={v.id} onClick={() => newDeck(v)}>
                    {v.title || "無題"}（{v.slides.length}枚）
                  </button>
                ))}
              </>
            ) : (
              <>
                <h3>
                  {modal === "sync"
                    ? "同期フォルダを使う"
                    : "ファイルが更新されています"}
                </h3>
                <p>
                  {modal === "sync"
                    ? "Google Drive や OneDrive のデスクトップアプリで同期しているフォルダに保存してください。別の端末からは同期後に「開く」で読み込めます。編集内容を反映するには毎回ファイルに保存してください。"
                    : "変更が競合しています。別名で保存し、両方の内容を確認してください。"}
                </p>
                {modal === "sync" && "showDirectoryPicker" in window && (
                  <>
                    <p>
                      自動バックアップを有効にすると、この資料を開いている間、編集が10秒止まるたびに選んだフォルダに新しいファイルを作ります。古いファイルは残ります。
                    </p>
                    {backup ? (
                      <button onClick={() => folder(null)}>
                        {backup.name} への保存を停止
                      </button>
                    ) : (
                      <button onClick={enableBackup}>
                        <FolderSync />
                        自動バックアップを有効化
                      </button>
                    )}
                    <hr />
                  </>
                )}
                <button
                  className="primary"
                  onClick={() => {
                    show("");
                    save(true);
                  }}
                >
                  名前を付けて保存
                </button>
              </>
            )}
          </section>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
async function init() {
  let d;
  try {
    d = await get(key((await get(savedKey)) ?? ""));
  } catch {}
  createRoot(document.getElementById("root")!).render(
    <App initial={valid(d) ? d : example()} />,
  );
}
init();
