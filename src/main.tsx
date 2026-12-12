import { Timeline, EffectSelect } from "./Timeline";
import { appendMotion, setEffect, timing } from "./motion";
import { Sparkles } from "lucide-react";
import { Masters, masterFields } from "./MasterDialog";
import {
  background,
  compose,
  composed,
  field,
  insertPages,
  resizePage,
  subset,
} from "./masters";
import { PanelsLeftBottom, Hash, LetterText, Check, Eye } from "lucide-react";
import { SearchDialog } from "./Search";
import { Sorter } from "./Sorter";
import { Search, LayoutGrid } from "lucide-react";
import Papa from "papaparse";
import { FormulaEditor } from "./Formula";
import { ImportDialog } from "./ImportDialog";
import { type ImportResult } from "./pptx";
import { shapes, type Preset } from "./shapes";
import { patchItem, format, segments } from "./runs";
import { Import } from "lucide-react";
import { Presenter, openConsole } from "./Presenter";
import { MonitorPlay } from "lucide-react";
import { Gallery, palettes, themed } from "./Gallery";
import { PanelsTopLeft } from "lucide-react";
import { editablePptx, exportImage } from "./files";
import { DataEditor, SwitchType, sample } from "./Data";
import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  type PointerEvent as PE,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { Writer, lastOpened, type DocumentRef } from "./vault";
import { Library } from "./Library";
import { History } from "lucide-react";
import {
  Undo2,
  Redo2,
  ChevronDown,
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
import {
  arrange,
  bounds,
  cloneSet,
  expand,
  frame,
  locked,
  resize,
  rotated,
  snapAxis,
  type Box,
} from "./geometry";
import { Align, SelectionBar, LayersPanel } from "./Arrange";
import {
  Layers,
  Italic,
  Underline,
  FlipHorizontal,
  FlipVertical,
  ChartColumn,
  RotateCw,
} from "lucide-react";
import "./style.css";
import "./studio.css";

type Snap = { d: Deck; n: number };
type Link = { handle: FileSystemFileHandle; stamp: number };
const pickerOptions: FilePickerOptions = {
  types: [
    { description: "Lamina", accept: { "application/zip": [".lamina"] } },
  ],
};

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
function App({ initial, source }: { initial: Deck; source?: DocumentRef }) {
  const writer = useRef(new Writer(source));
  const [incoming, preview] = useState<ImportResult>();
  const [range, highlight] = useState<{
    id: string;
    start: number;
    end: number;
  }>();
  const pptFile = useRef<HTMLInputElement>(null);
  const [reading, loading] = useState(false);
  const [snap, update] = useState<Snap>({ d: initial, n: 0 });
  const [masterId, setMaster] = useState("");
  const [ghost, see] = useState(true);
  const { d, n } = snap,
    master = d.masters?.find((m) => m.id === masterId),
    page = d.slides[n],
    s = master ?? page,
    W = d.width;
  const cues = timing(s).byId;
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
    [busy, wait] = useState(false);
  const Z = fit * zoom;
  const [layers, setLayers] = useState(false);
  const [guides, guide] = useState<{ x?: number; y?: number }>({});
  const [marquee, marque] = useState<Box>();
  const paper = useRef<HTMLDivElement>(null);
  const box = chosen.length ? bounds(chosen.map(rotated)) : null;
  function group() {
    if (chosen.length > 1)
      modify({
        group: chosen.every((t) => t.group && t.group === chosen[0].group)
          ? undefined
          : uid(),
      });
  }
  function layer(step: number) {
    const items = [...s.items];
    for (
      let i = step === 1 ? items.length - 2 : 1;
      i >= 0 && i + step >= 0 && i < items.length && i + step < items.length;
      i -= step
    ) {
      if (ids.includes(items[i].id) && !ids.includes(items[i + step].id))
        [items[i], items[i + step]] = [items[i + step], items[i]];
    }
    change({ items });
  }
  function pick(id: string, shift: boolean) {
    const group = expand(s.items, [id]);
    return shift
      ? ids.includes(id)
        ? ids.filter((i) => !group.includes(i))
        : [...ids, ...group]
      : ids.includes(id)
        ? ids
        : group;
  }
  function point(ev: PE) {
    const r = paper.current!.getBoundingClientRect();
    return { x: (ev.clientX - r.x) / Z, y: (ev.clientY - r.y) / Z };
  }
  function selectRect(ev: PE) {
    if (ev.button !== 0) return;
    const p = point(ev);
    clear();
    if (p.x < 0 || p.x > W || p.y < 0 || p.y > 720) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    drag.current = {
      start: snap,
      ...p,
      mode: "marquee",
      moved: false,
      ids: ev.shiftKey ? ids : [],
    };
  }
  function dragEnd() {
    drag.current = null;
    guide({});
    marque(undefined);
  }

  const stage = useRef<HTMLDivElement>(null),
    pic = useRef<HTMLInputElement>(null),
    openInput = useRef<HTMLInputElement>(null),
    link = useRef<Link | null>(null);
  const past = useRef<Snap[]>([]),
    future = useRef<Snap[]>([]),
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
    highlight(undefined);
    select([]);
    edit("");
    toggle("");
  }
  function move(index: number) {
    clear();
    update({ d, n: clamp(index, 0, d.slides.length - 1) });
  }
  function exitMaster() {
    clear();
    setMaster("");
  }
  function change(a: Partial<Slide>, tag = "") {
    if (master)
      return commit(
        {
          ...d,
          masters: d.masters?.map((m) => (m === master ? { ...m, ...a } : m)),
        },
        n,
        tag,
      );
    commit(
      { ...d, slides: d.slides.map((v, i) => (i === n ? { ...v, ...a } : v)) },
      n,
      tag,
    );
  }
  function modify(a: Partial<Item>, tag = "") {
    change(
      { items: s.items.map((t) => (ids.includes(t.id) ? patchItem(t, a) : t)) },
      tag,
    );
  }
  function selectedText(id: string, el: HTMLTextAreaElement) {
    const { selectionStart: start, selectionEnd: end } = el;
    highlight(start !== end ? { id, start, end } : undefined);
  }
  function rangeTools(t: Item) {
    if (!range || range.id !== t.id || t.kind !== "text") return null;
    const { start, end } = range;
    const r = segments(t).find((v) => v.start <= start && v.end > start);
    if (!r) return null;
    function mark(m: Parameters<typeof format>[3]) {
      modify({ runs: format(t, start, end, m) });
    }
    return (
      <div
        className="rangeTools"
        onPointerDown={(ev) => {
          if ((ev.target as Element).closest("button")) ev.preventDefault();
        }}
      >
        <button
          title="選択範囲を太字"
          className={r.bold ? "active" : ""}
          onClick={() => mark({ bold: !r.bold })}
        >
          <Bold />
        </button>
        <button
          title="選択範囲を斜体"
          className={r.italic ? "active" : ""}
          onClick={() => mark({ italic: !r.italic })}
        >
          <Italic />
        </button>
        <button
          title="選択範囲に下線"
          className={r.underline ? "active" : ""}
          onClick={() => mark({ underline: !r.underline })}
        >
          <Underline />
        </button>
        <input
          aria-label="選択範囲の色"
          type="color"
          value={r.color}
          onChange={(ev) => mark({ color: ev.target.value })}
        />
        <button
          title="文字を小さく"
          onClick={() => mark({ size: Math.max(1, r.size - 2) })}
        >
          <Minus />
        </button>
        <button title="文字を大きく" onClick={() => mark({ size: r.size + 2 })}>
          <Plus />
        </button>
      </div>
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
  function addSlide(v = slide(), copy = false) {
    const slides = d.slides.slice();
    slides.splice(n + 1, 0, copy ? v : { ...v, masterId: d.defaultMaster });
    commit({ ...d, slides }, n + 1);
    clear();
  }
  function duplicate() {
    addSlide({ ...page, id: uid(), items: cloneSet(page.items) }, true);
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
    change({ items: appendMotion(s.items, items) });
    select(items.map((t) => t.id));
    toggle("");
    edit("");
  }
  function paste(items: Item[]) {
    if (items.length)
      add(...cloneSet(items).map((t) => ({ ...t, x: t.x + 25, y: t.y + 25 })));
  }
  function remove() {
    change({ items: s.items.filter((t) => !ids.includes(t.id)) });
    clear();
  }
  function insert(k: Kind, value = "", preset?: Preset) {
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
      palettes[d.palette ?? 0][["text", "math", "table"].includes(k) ? 1 : 0],
    );
    if (preset) obj.preset = preset;
    const obstacles = s.items.filter(
      (t) => !t.hidden && t.w * t.h < W * 720 * 0.85,
    );
    const cost = (x: number, y: number) =>
      obstacles.reduce((total, t) => {
        const overlapX = Math.max(
          0,
          Math.min(x + w + 10, t.x + t.w) - Math.max(x - 10, t.x),
        );
        const overlapY = Math.max(
          0,
          Math.min(y + h + 10, t.y + t.h) - Math.max(y - 10, t.y),
        );
        return total + overlapX * overlapY;
      }, 0);
    let score = cost(obj.x, obj.y);
    if (score > 0) {
      search: for (let y = 60; y < 720 - h - 20; y += 20)
        for (let x = 70; x < W - w - 20; x += 20) {
          const next = cost(x, y);
          if (next < score) {
            obj.x = x;
            obj.y = y;
            score = next;
          }
          if (score === 0) break search;
        }
    }
    add(obj);
    if (["table", "chart", "math"].includes(k)) panel(true);
    if (k === "text") {
      edit(obj.id);
      highlight(undefined);
    }
  }
  const session = useRef(0);
  const saving = useRef(false);
  function newDeck(v: Deck, l: Link | null = null, existing?: DocumentRef) {
    setMaster("");
    writer.current = new Writer(existing);
    session.current++;
    folder(null);
    link.current = l;
    past.current = [];
    future.current = [];
    clear();
    show("");
    magnify(1);
    update({ d: v, n: 0 });
  }
  function importDeck(data: Deck, insert: boolean) {
    preview(undefined);
    if (!insert) return newDeck(data);
    commit(insertPages(d, n, data), n + 1);
    clear();
    show("");
  }
  async function load(file: File, handle?: FileSystemFileHandle) {
    if (/\.pptx$/i.test(file.name)) {
      loading(true);
      wait(true);
      try {
        const { readPptx } = await import("./pptx");
        const result = await readPptx(file);
        preview(result);
        show("import");
      } catch (err) {
        say(
          err instanceof Error && err.message === "size"
            ? "この資料は読み込み上限を超えています"
            : "PPTX を開けません。ファイル形式とパスワード保護を確認してください。",
        );
      } finally {
        loading(false);
        wait(false);
      }
      return;
    }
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
      const [handle] = await window.showOpenFilePicker({
        types: [
          {
            description: "Lamina / PowerPoint",
            accept: { "application/zip": [".lamina", ".pptx"] },
          },
        ],
      });
      await load(await handle.getFile(), handle);
    } catch (err) {
      problem(err);
    }
  }
  async function save(as = false) {
    const name =
      (d.title || "Lamina").replace(/[\\/:*?"<>|]/g, "_") + ".lamina";
    if (!("showSaveFilePicker" in window)) return download(pack(d), name);
    if (saving.current) return say("ファイルに保存中です");
    const token = session.current;
    saving.current = true;
    try {
      const prev = as ? null : link.current;
      if (prev && (await prev.handle.getFile()).lastModified !== prev.stamp) {
        show("conflict");
        return;
      }
      const handle =
        prev?.handle ??
        (await window.showSaveFilePicker({
          ...pickerOptions,
          suggestedName: name,
        }));
      const stamp = prev?.stamp ?? (await handle.getFile()).lastModified;
      const stream = await handle.createWritable();
      try {
        await stream.write(pack(d));
        if ((await handle.getFile()).lastModified !== stamp) {
          await stream.abort();
          if (token === session.current) show("conflict");
          else say("保存先が更新されたため上書きを中止しました");
          return;
        }
        await stream.close();
      } catch (err) {
        await stream.abort().catch(() => {});
        throw err;
      }
      const written = await handle.getFile();
      if (token !== session.current) return;
      link.current = { handle, stamp: written.lastModified };
      say("ファイルに保存しました");
    } catch (err) {
      problem(err);
    } finally {
      saving.current = false;
    }
  }
  function recent() {
    show("library");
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
  const latest = useRef({ snap, commit, add, master });
  latest.current = { snap, commit, add, master };
  function picture(file?: File) {
    const token = session.current;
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
        if (token !== session.current) return;
        const live = latest.current;
        const current = live.snap.d;
        const target = current.slides.findIndex((v) => v.id === s.id);
        if (!master && target < 0) return;
        const image = item(
          "image",
          (current.width - w) / 2,
          (720 - h) / 2,
          w,
          h,
          img.src,
        );
        if (master) {
          const m = current.masters?.find((v) => v.id === master.id);
          if (!m) return;
          if (live.master === m) live.add(image);
          else
            live.commit({
              ...current,
              masters: current.masters?.map((v) =>
                v === m ? { ...m, items: [...m.items, image] } : v,
              ),
            });
        } else if (target === live.snap.n && !live.master) live.add(image);
        else
          live.commit({
            ...current,
            slides: current.slides.map((v, i) =>
              i === target ? { ...v, items: [...v.items, image] } : v,
            ),
          });
      };
      img.onerror = () => say("画像を読み込めません");
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }
  useLayoutEffect(() => {
    let active = true;
    status("保存中");
    const owner = writer.current;
    owner.save(d).then(
      (conflict) => {
        if (!active || writer.current !== owner) return;
        status("保存済み");
        if (conflict) {
          writer.current = owner.adopt(conflict);
          session.current++;
          link.current = null;
          folder(null);
          for (const history of [past, future])
            history.current = history.current.map((v) => ({
              ...v,
              d: { ...v.d, id: conflict.id, title: conflict.title },
            }));
          update((v) => ({
            ...v,
            d: { ...v.d, id: conflict.id, title: conflict.title },
          }));
          say("別のタブで変更されたため、競合コピーに保存しました");
        }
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
  const desk = useRef<Window | null>(null);
  function start(withNotes = false) {
    if (withNotes) {
      desk.current = openConsole();
      if (!desk.current) {
        say("発表者ツールを開くにはポップアップを許可してください");
        return;
      }
    }
    clear();
    play(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
  function stop() {
    desk.current?.close();
    desk.current = null;
    play(false);
    if (document.fullscreenElement) document.exitFullscreen();
  }
  useEffect(() => {
    const resize = () => {
      if (!document.fullscreenElement) stop();
    };
    document.addEventListener("fullscreenchange", resize);
    return () => document.removeEventListener("fullscreenchange", resize);
  }, []);
  useEffect(() => {
    const type = "application/x-lamina-selection";
    const canHandle = (ev: ClipboardEvent) =>
      !modal &&
      !busy &&
      !present &&
      !(ev.target as Element)?.closest?.(
        "input,textarea,select,[contenteditable]",
      ) &&
      !!ev.clipboardData;
    function copy(ev: ClipboardEvent) {
      if (!canHandle(ev) || (master && !e)) return;
      const page = e ? { ...slide(), items: chosen } : s;
      const text = page.items
        .filter(
          (t) =>
            ["text", "math", "table", "chart"].includes(t.kind) && !t.hidden,
        )
        .map((t) => t.value)
        .join("\n");
      ev.clipboardData!.setData(
        type,
        JSON.stringify({
          page,
          width: W,
          whole: !e,
          masters: e ? undefined : subset(d, [page]).masters,
        }),
      );
      ev.clipboardData!.setData("text/plain", text || d.title);
      ev.preventDefault();
      if (ev.type === "cut") {
        if (e) remove();
        else removeSlide();
      }
    }
    function pasteClipboard(ev: ClipboardEvent) {
      if (!canHandle(ev)) return;
      const data = ev.clipboardData!;
      const original = data.getData(type);
      if (original) {
        try {
          const { page, width, whole, masters } = JSON.parse(original);
          if (whole && master) return;
          const deck = { ...blank(), width, slides: [page], masters };
          if (!valid(deck)) return;
          if (whole)
            importDeck(
              {
                ...deck,
                slides: [{ ...page, id: uid(), items: cloneSet(page.items) }],
              },
              true,
            );
          else paste(page.items);
        } catch {
          say("貼り付けできない形式です");
        }
      } else {
        const f = Array.from(data.files).find((f) =>
          f.type.startsWith("image/"),
        );
        const text = data.getData("text/plain");
        if (f) picture(f);
        else if (text.includes("\t")) {
          const rows = Papa.parse<string[]>(text.replace(/\r?\n$/, ""), {
            delimiter: "\t",
          }).data;
          if (rows.length > 1000 || rows.some((r) => r.length > 50))
            return say("上限は 1,000 行 × 50 列です");
          insert("table", Papa.unparse(rows, { newline: "\n" }));
        } else if (text) {
          const h = Math.min(
            600,
            Math.max(
              80,
              (text.split("\n").length + Math.floor(text.length / 37)) * 46,
            ),
          );
          add(item("text", W * 0.1, 360 - h / 2, W * 0.8, h, text, 30));
        } else return;
      }
      ev.preventDefault();
    }
    document.addEventListener("copy", copy);
    document.addEventListener("cut", copy);
    document.addEventListener("paste", pasteClipboard);
    return () => {
      document.removeEventListener("copy", copy);
      document.removeEventListener("cut", copy);
      document.removeEventListener("paste", pasteClipboard);
    };
  });
  useEffect(() => {
    function keyboard(ev: KeyboardEvent) {
      if (ev.isComposing || busy) return;
      const k = ev.key.toLowerCase(),
        cmd = ev.metaKey || ev.ctrlKey;
      if (modal) {
        if (k === "escape") {
          preview(undefined);
          show("");
        }
        return;
      }
      if (present) return;
      if (cmd && k === "f") {
        ev.preventDefault();
        exitMaster();
        show("search");
        return;
      }
      if (cmd && k === "s") {
        ev.preventDefault();
        save(ev.shiftKey);
        return;
      }
      if (k === "escape") {
        if (master && !ids.length && !editing) setMaster("");
        clear();
        (document.activeElement as HTMLElement)?.blur();
        return;
      }
      if ((ev.target as Element).closest("input,textarea,select")) return;
      if (cmd) {
        if (k === "z") history(!ev.shiftKey);
        else if (k === "y") history(false);
        else if (k === "o") open();
        else if (k === "a")
          select(
            expand(
              s.items,
              s.items.map((a) => a.id),
            ),
          );
        else if (k === "g") group();
        else if (k === "b" && e) modify({ bold: !e.bold });
        else if (k === "i" && e) modify({ italic: !e.italic });
        else if (k === "u" && e) modify({ underline: !e.underline });
        else if (k === "m") {
          if (!master) addSlide();
        } else if (k === "d") e ? paste(chosen) : !master && duplicate();
        else return;
      } else if (k === "delete" || k === "backspace")
        e ? remove() : !master && removeSlide();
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
    const group = pick(t.id, ev.shiftKey);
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
    if (a.mode === "marquee") {
      const p = point(ev),
        r = frame(a.x, a.y, p.x, p.y);
      marque(r);
      const touched = s.items.filter((t) => {
        const b = rotated(t);
        return (
          b.x < r.x + r.w &&
          b.x + b.w > r.x &&
          b.y < r.y + r.h &&
          b.y + b.h > r.y
        );
      });
      select(expand(s.items, [...a.ids, ...touched.map((t) => t.id)]));
      return;
    }
    let dx = (ev.clientX - a.x) / Z,
      dy = (ev.clientY - a.y) / Z;
    if (!a.moved) {
      if (Math.hypot(dx, dy) < 3) return;
      past.current.push(a.start);
      if (past.current.length > 80) past.current.shift();
      future.current = [];
      a.moved = true;
    }
    const original = (
      a.start.d.masters?.find((m) => m.id === master?.id) ?? a.start.d.slides[n]
    ).items;
    if (!a.mode && a.ids.length) {
      const r = bounds(
        original.filter((t) => a.ids.includes(t.id)).map(rotated),
      );
      if (grid) {
        dx = Math.round((r.x + dx) / 20) * 20 - r.x;
        dy = Math.round((r.y + dy) / 20) * 20 - r.y;
      } else if (!ev.altKey) {
        const others = original
          .filter((t) => !a.ids.includes(t.id) && !t.hidden)
          .map(rotated);
        const sx = snapAxis(
          r.x,
          r.w,
          dx,
          [
            0,
            W / 2,
            W,
            ...others.flatMap((b) => [b.x, b.x + b.w / 2, b.x + b.w]),
          ],
          5 / Z,
        );
        const sy = snapAxis(
          r.y,
          r.h,
          dy,
          [
            0,
            360,
            720,
            ...others.flatMap((b) => [b.y, b.y + b.h / 2, b.y + b.h]),
          ],
          5 / Z,
        );
        dx = sx.value;
        dy = sy.value;
        guide({ x: sx.guide, y: sy.guide });
      } else guide({});
    }
    const items = original.map((t) => {
      if (!a.ids.includes(t.id)) return t;
      if (a.mode === "rotate") {
        const p = point(ev);
        const angle =
          90 +
          (Math.atan2(p.y - t.y - t.h / 2, p.x - t.x - t.w / 2) * 180) /
            Math.PI;
        return {
          ...t,
          angle: ev.shiftKey ? Math.round(angle / 15) * 15 : Math.round(angle),
        };
      }
      if (a.mode)
        return resize(
          t,
          a.mode,
          dx,
          dy,
          t.kind === "image" ? !ev.shiftKey : ev.shiftKey,
        );
      return { ...t, x: t.x + dx, y: t.y + dy };
    });
    update({
      n,
      d: master
        ? {
            ...d,
            masters: d.masters?.map((m) =>
              m === master ? { ...m, items } : m,
            ),
          }
        : {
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
          key={e!.id + prop}
          defaultValue={Math.round(e![prop])}
          ref={(node) => {
            if (node && document.activeElement !== node)
              node.value = String(Math.round(e![prop]));
          }}
          onBlur={(a) => (a.target.value = String(Math.round(e![prop])))}
          onChange={(a) =>
            a.target.value !== "" &&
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
  async function ppt(editable = false) {
    wait(true);
    try {
      await (editable ? editablePptx : powerPoint)(d);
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
        accept=".lamina,.pptx"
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
      <input
        ref={pptFile}
        type="file"
        hidden
        accept=".pptx"
        onChange={(ev) => {
          const f = ev.target.files?.[0];
          if (f) load(f);
          ev.target.value = "";
        }}
      />
      <main inert={present || !!modal || busy}>
        {master ? (
          <header className="masterHeader">
            <button title="マスター一覧" onClick={() => show("masters")}>
              <PanelsLeftBottom />
            </button>
            <strong>マスター</strong>
            <input
              aria-label="マスター名"
              value={master.name}
              onChange={(ev) => change({ name: ev.target.value }, "masterName")}
            />
            <small>
              {d.slides.filter((v) => v.masterId === master.id).length} 枚
            </small>
            <b />
            <button
              title="資料名を挿入"
              onClick={() => add(masterFields(d)[0])}
            >
              <LetterText />
              <span>資料名</span>
            </button>
            <button
              title="ページ番号を挿入"
              onClick={() => add(masterFields(d)[1])}
            >
              <Hash />
              <span>ページ番号</span>
            </button>
            <button
              title="本文を透かして表示"
              className={ghost ? "active" : ""}
              onClick={() => see(!ghost)}
            >
              <Eye />
            </button>
            <button className="primary" onClick={exitMaster}>
              <Check />
              完了
            </button>
          </header>
        ) : (
          <header>
            <button className="brand" title="ライブラリ" onClick={recent}>
              <img width={33} src="./logo.svg" />
              Lamina
            </button>
            <i />
            {drop(
              "files",
              "ファイル",
              <>
                {action("新規作成", <FilePlus />, () => newDeck(blank()))}
                {action("開く", <FolderOpen />, open, "Ctrl O")}
                {action("PowerPoint を取り込む", <Import />, () =>
                  pptFile.current?.click(),
                )}
                {action("スライドマスター", <PanelsLeftBottom />, () =>
                  show("masters"),
                )}
                {action(
                  "検索と置換",
                  <Search />,
                  () => show("search"),
                  "Ctrl F",
                )}
                {action("この端末の資料", <HardDrive />, recent)}
                {action("変更履歴", <History />, () => show("versions"))}
                <hr />
                {action("保存", <Save />, () => save(), "Ctrl S")}
                {action(
                  "名前を付けて保存",
                  <Copy />,
                  () => save(true),
                  "Ctrl Shift S",
                )}
                {action("同期フォルダを使う", <FolderSync />, () =>
                  show("sync"),
                )}
                <hr />
                {action("サンプルを開く", <Monitor />, () =>
                  newDeck(example()),
                )}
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
                {action("PowerPoint（編集可能）", <Monitor />, () => ppt(true))}
                {action("PowerPoint（画像）", <Monitor />, () => ppt())}
                {action("PNG", <Picture />, () =>
                  exportImage(d, n).catch(problem),
                )}
              </>,
              "export",
            )}
            <button title="発表者ツール" onClick={() => start(true)}>
              <MonitorPlay />
            </button>
            <button className="primary" onClick={() => start()}>
              <Play size={16} fill="currentColor" />
              発表
            </button>
          </header>
        )}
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
          {master ? (
            <button title="マスター一覧" onClick={() => show("masters")}>
              <PanelsLeftBottom />
              マスター
            </button>
          ) : (
            <button onClick={() => show("gallery")}>
              <PanelsTopLeft />
              テンプレート
            </button>
          )}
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
              <hr />
              <div className="presets">
                {(Object.keys(shapes) as Preset[]).map((name) => (
                  <button
                    key={name}
                    onClick={() => insert("rect", "", name)}
                    title={shapes[name][0]}
                  >
                    <svg viewBox="0 0 100 100">
                      <polygon points={shapes[name][1]} />
                    </svg>
                  </button>
                ))}
              </div>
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
          <button onClick={() => insert("chart", sample)}>
            <ChartColumn />
            グラフ
          </button>
          <b />
          <button
            title="レイヤー"
            className={layers ? "active" : ""}
            onClick={() => {
              panel(true);
              setLayers(!layers);
            }}
          >
            <Layers />
          </button>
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
                      <Render s={compose(d, j)} />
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
              onPointerDown={selectRect}
              onPointerMove={moving}
              onPointerUp={dragEnd}
              onPointerCancel={dragEnd}
              onDragOver={(a) => a.preventDefault()}
              onDrop={(a) => {
                a.preventDefault();
                const f = a.dataTransfer.files[0];
                if (f)
                  /\.(lamina|pptx)$/i.test(f.name)
                    ? !master && load(f)
                    : picture(f);
              }}
            >
              <div className="sheet" style={{ width: W * Z, height: 720 * Z }}>
                <div
                  ref={paper}
                  className={"paper " + (grid ? "grid" : "")}
                  style={{
                    backgroundColor: page.bg,
                    width: W,
                    transform: "scale(" + Z + ")",
                  }}
                >
                  {!master && page.masterId && (
                    <div className="inherited">
                      <Render s={{ ...page, items: background(d, n) }} />
                    </div>
                  )}
                  {s.items
                    .filter((t) => !t.hidden)
                    .map((t) => (
                      <div
                        key={t.id}
                        className={
                          "element " + (ids.includes(t.id) ? "selected" : "")
                        }
                        style={
                          {
                            ...style(t),
                            pointerEvents: locked(t) ? "none" : undefined,
                            "--unit": 1 / Z,
                          } as React.CSSProperties
                        }
                        onPointerDown={(ev) => begin(ev, t)}
                        onDoubleClick={() => {
                          if (t.kind === "text") {
                            select([t.id]);
                            edit(t.id);
                          } else if (["table", "chart"].includes(t.kind)) {
                            select([t.id]);
                            show("data");
                          } else panel(true);
                        }}
                      >
                        {editing === t.id ? (
                          <textarea
                            onSelect={(a) =>
                              selectedText(t.id, a.currentTarget)
                            }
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
                          <Visual e={master ? field(t, d, n) : t} />
                        )}
                        {!master && t.animation && (
                          <span className="animationOrder">
                            {cues.get(t.id)?.click || "▶"}
                          </span>
                        )}
                        {ids.includes(t.id) &&
                          ids.length === 1 &&
                          [
                            "tl",
                            "tr",
                            "bl",
                            "br",
                            "t",
                            "r",
                            "b",
                            "l",
                            "rotate",
                          ].map((m) => (
                            <div
                              key={m}
                              className={"handle " + m}
                              onPointerDown={(ev) => begin(ev, t, m)}
                            >
                              {m === "rotate" && <RotateCw />}
                            </div>
                          ))}
                      </div>
                    ))}
                  {master && ghost && (
                    <div className="inherited ghost">
                      <Render s={page} />
                    </div>
                  )}
                </div>
                {guides.x !== undefined && (
                  <div className="guide gx" style={{ left: guides.x * Z }} />
                )}
                {guides.y !== undefined && (
                  <div className="guide gy" style={{ top: guides.y * Z }} />
                )}
                {marquee && (
                  <div
                    className="marquee"
                    style={{
                      left: marquee.x * Z,
                      top: marquee.y * Z,
                      width: marquee.w * Z,
                      height: marquee.h * Z,
                    }}
                  />
                )}
                {box && !editing && !marquee && (
                  <div
                    className="floater"
                    style={{
                      left: clamp((box.x + box.w / 2) * Z, 110, W * Z - 110),
                      top:
                        box.y * Z > 80
                          ? box.y * Z - 76
                          : Math.min(720 * Z - 38, (box.y + box.h) * Z + 12),
                    }}
                  >
                    <SelectionBar
                      items={chosen}
                      group={group}
                      copy={() => paste(chosen)}
                      remove={remove}
                      lock={() => {
                        modify({ locked: true });
                        clear();
                        panel(true);
                        setLayers(true);
                      }}
                      layer={layer}
                    />
                  </div>
                )}
              </div>
            </div>
            {notes && !master && (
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
                {e ? "オブジェクト" : master ? "マスター" : "スライド設定"}
                <b />
                <button title="閉じる" onClick={() => panel(false)}>
                  <X size={16} />
                </button>
              </h3>
              {layers && (
                <LayersPanel
                  items={s.items}
                  ids={ids}
                  pick={(id, shift) =>
                    select(shift ? pick(id, true) : expand(s.items, [id]))
                  }
                  update={(items) => {
                    change({ items });
                    select(expand(items, ids));
                  }}
                />
              )}
              {!e && master ? (
                <article>
                  <button
                    className="masterLink"
                    onClick={() => show("masters")}
                  >
                    <PanelsLeftBottom />
                    マスター一覧
                  </button>
                  <button onClick={() => pic.current?.click()}>
                    <Picture />
                    画像を挿入
                  </button>
                  <button onClick={() => add(masterFields(d)[0])}>
                    <LetterText />
                    資料名
                  </button>
                  <button onClick={() => add(masterFields(d)[1])}>
                    <Hash />
                    ページ番号
                  </button>
                </article>
              ) : !e ? (
                <>
                  <article>
                    <button
                      className="masterLink"
                      onClick={() => show("masters")}
                    >
                      <PanelsLeftBottom />
                      スライドマスター
                    </button>
                    <button onClick={() => show("timeline")}>
                      <Sparkles />
                      アニメーション
                    </button>
                    <label>テーマ</label>
                    <div className="themes">
                      {palettes.map((colors, index) => (
                        <button
                          key={index}
                          title={
                            [
                              "ブルー",
                              "ティール",
                              "オレンジ",
                              "バイオレット",
                              "スレート",
                              "ローズ",
                            ][index]
                          }
                          className={index === (d.palette ?? 0) ? "chosen" : ""}
                          style={{ background: colors[2], color: colors[1] }}
                          onClick={() =>
                            commit({
                              ...d,
                              palette: index,
                              masters: d.masters?.map((v) =>
                                themed(v, colors, palettes[d.palette ?? 0]),
                              ),
                              slides: d.slides.map((v) =>
                                themed(v, colors, palettes[d.palette ?? 0]),
                              ),
                            })
                          }
                        >
                          Aa
                          <span style={{ background: colors[0] }} />
                        </button>
                      ))}
                    </div>
                    <label>サイズ</label>
                    <select
                      value={W}
                      onChange={(a) => {
                        const width = +a.target.value,
                          r = width / W;
                        commit({
                          ...d,
                          width,
                          slides: d.slides.map((v) => resizePage(v, r)),
                          masters: d.masters?.map((v) => resizePage(v, r)),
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
                          onClick={() =>
                            addSlide(
                              themed(
                                slide(layout(j, W)),
                                palettes[d.palette ?? 0],
                              ),
                            )
                          }
                        >
                          <div className={"layout l" + j}>
                            <div />
                            <span />
                            <span />
                          </div>
                        </button>
                      ))}
                    </div>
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
                  <Align
                    items={chosen}
                    run={(i) => change({ items: arrange(s.items, ids, W, i) })}
                  />
                  {e &&
                    ids.length === 1 &&
                    ["chart", "table"].includes(e.kind) && (
                      <article>
                        <SwitchType e={e} set={modify} />
                        <button
                          className="editData"
                          onClick={() => show("data")}
                        >
                          <Table2 />
                          データを編集
                        </button>
                        {e.kind === "table" && num("size", "文字サイズ")}
                      </article>
                    )}
                  {ids.length === 1 && ["text", "math"].includes(e.kind) && (
                    <article>
                      {e.kind === "math" ? (
                        <FormulaEditor
                          key={e.id}
                          value={e.value}
                          set={(value) => modify({ value }, e.id)}
                        />
                      ) : (
                        <>
                          <label>テキスト</label>
                          <textarea
                            key={e.id}
                            onSelect={(a) =>
                              selectedText(e.id, a.currentTarget)
                            }
                            value={e.value}
                            onChange={(a) => {
                              highlight(undefined);
                              modify({ value: a.target.value }, e.id);
                            }}
                          />
                          {rangeTools(e)}
                          <label className="inlineToggle">
                            <input
                              type="checkbox"
                              checked={e.inlineTex !== false}
                              onChange={() =>
                                modify({ inlineTex: e.inlineTex === false })
                              }
                            />{" "}
                            インライン数式
                          </label>
                        </>
                      )}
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
                          <button
                            title="斜体"
                            className={e.italic ? "active" : ""}
                            onClick={() => modify({ italic: !e.italic })}
                          >
                            <Italic />
                          </button>
                          <button
                            title="下線"
                            className={e.underline ? "active" : ""}
                            onClick={() => modify({ underline: !e.underline })}
                          >
                            <Underline />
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
                        <label className="row">
                          不透明度
                          <input
                            type="range"
                            min="0.05"
                            max="1"
                            step=".05"
                            value={e.opacity ?? 1}
                            onChange={(a) =>
                              modify({ opacity: +a.target.value }, "opacity")
                            }
                          />
                        </label>
                        {e.kind === "text" && (
                          <label className="row">
                            行間
                            <input
                              type="range"
                              min=".8"
                              max="2.5"
                              step=".05"
                              value={e.lineHeight ?? 1.4}
                              onChange={(a) =>
                                modify(
                                  { lineHeight: +a.target.value },
                                  "spacing",
                                )
                              }
                            />
                          </label>
                        )}
                        {e.kind === "image" && (
                          <>
                            <div className="row">
                              <button
                                title="左右反転"
                                className={e.flipX ? "active" : ""}
                                onClick={() => modify({ flipX: !e.flipX })}
                              >
                                <FlipHorizontal />
                              </button>
                              <button
                                title="上下反転"
                                className={e.flipY ? "active" : ""}
                                onClick={() => modify({ flipY: !e.flipY })}
                              >
                                <FlipVertical />
                              </button>
                              <select
                                value={e.crop ?? "fill"}
                                onChange={(a) =>
                                  modify({
                                    crop: a.target.value as Item["crop"],
                                  })
                                }
                              >
                                <option value="fill">伸縮</option>
                                <option value="contain">全体</option>
                                <option value="cover">切り抜き</option>
                              </select>
                            </div>
                          </>
                        )}
                        {["rect", "image"].includes(e.kind) && !e.preset && (
                          <label className="row">
                            角丸
                            <input
                              type="range"
                              max={Math.min(e.w, e.h) / 2}
                              value={e.radius ?? 0}
                              onChange={(a) =>
                                modify({ radius: +a.target.value }, "radius")
                              }
                            />
                          </label>
                        )}
                        {["rect", "image", "ellipse"].includes(e.kind) && (
                          <>
                            <label className="row">
                              枠線
                              <input
                                type="range"
                                max="24"
                                value={e.stroke ?? 0}
                                onChange={(a) =>
                                  modify({ stroke: +a.target.value }, "stroke")
                                }
                              />
                            </label>
                            {!!e.stroke &&
                              color(e.borderColor ?? ink, (borderColor) =>
                                modify({ borderColor }),
                              )}
                            <label>
                              <input
                                type="checkbox"
                                checked={!!e.shadow}
                                onChange={() => modify({ shadow: !e.shadow })}
                              />{" "}
                              シャドウ
                            </label>
                          </>
                        )}
                        {!master && (
                          <>
                            <label>アニメーション</label>
                            <EffectSelect
                              value={e.animation}
                              set={(animation) =>
                                change({
                                  items: setEffect(s.items, ids, animation),
                                })
                              }
                            />
                            <button
                              title="アニメーションの順序"
                              onClick={() => show("timeline")}
                            >
                              <Sparkles />
                              順序とタイミング
                            </button>
                          </>
                        )}
                        {["rect", "ellipse"].includes(e.kind) && (
                          <label>
                            <input
                              type="checkbox"
                              checked={!!e.noFill}
                              onChange={() =>
                                modify({
                                  noFill: !e.noFill,
                                  stroke: e.stroke || 2,
                                })
                              }
                            />{" "}
                            塗りつぶしなし
                          </label>
                        )}
                        {["line", "arrow"].includes(e.kind) && (
                          <label className="row">
                            線幅
                            <input
                              type="range"
                              min="1"
                              max="24"
                              value={e.stroke ?? 4}
                              onChange={(a) =>
                                modify({ stroke: +a.target.value }, "stroke")
                              }
                            />
                          </label>
                        )}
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
          <button
            title="スライド一覧"
            onClick={() => {
              clear();
              setMaster("");
              show("sorter");
            }}
          >
            <LayoutGrid size={16} />
            <span className="pageLabel">スライド</span> {n + 1} /{" "}
            {d.slides.length}
          </button>
          <i />
          <button
            className={notes ? "active" : ""}
            onClick={() => {
              exitMaster();
              note(!notes);
            }}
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
        <Presenter
          desk={desk.current}
          n={n}
          deck={composed(d)}
          move={move}
          stop={stop}
        />
      )}
      <style>{"@page{size:" + W + "px 720px;margin:0}"}</style>
      <div className="print">
        {d.slides.map((v, i) => (
          <div
            key={v.id}
            className="paper"
            style={{ width: W, background: v.bg }}
          >
            <Render s={compose(d, i)} />
          </div>
        ))}
      </div>
      {modal === "data" && e && (
        <DataEditor
          initial={e}
          close={() => show("")}
          apply={(item) => {
            modify(item);
            show("");
          }}
        />
      )}
      {modal === "timeline" && (
        <Timeline
          s={page}
          behind={background(d, n)}
          width={W}
          focus={e?.id}
          close={() => show("")}
          apply={(items) => {
            if (items !== page.items) change({ items });
            show("");
          }}
        />
      )}
      {modal === "masters" && (
        <Masters
          d={d}
          n={n}
          close={() => show("")}
          apply={(next, id) => {
            clear();
            show("");
            setMaster(id ?? "");
            const target =
              id && next.slides[n].masterId !== id
                ? next.slides.findIndex((v) => v.masterId === id)
                : -1;
            if (next !== d) commit(next, target < 0 ? n : target);
            else if (target >= 0) move(target);
            if (innerWidth <= 760) panel(false);
          }}
        />
      )}
      {modal === "sorter" && (
        <Sorter
          deck={d}
          page={n}
          change={(slides, i) => commit({ ...d, slides }, i)}
          close={(i) => {
            move(i);
            show("");
          }}
          undo={past.current.length ? () => history() : undefined}
          redo={future.current.length ? () => history(false) : undefined}
        />
      )}
      {modal === "gallery" && (
        <Gallery
          width={W}
          close={() => show("")}
          add={addSlide}
          create={newDeck}
        />
      )}
      {modal === "import" && incoming && (
        <ImportDialog
          data={incoming}
          close={() => {
            preview(undefined);
            show("");
          }}
          apply={importDeck}
        />
      )}
      {(modal === "library" || modal === "versions") && (
        <Library
          current={d}
          versions={modal === "versions"}
          close={() => show("")}
          open={(deck, ref) => newDeck(deck, null, ref)}
          insert={(v) => importDeck(v, true)}
        />
      )}
      {modal === "search" && (
        <SearchDialog
          deck={d}
          go={(page, id) => {
            show("");
            move(page);
            if (!id) note(true);
            else select(expand(d.slides[page].items, [id]));
          }}
          replace={(v, page) => {
            clear();
            commit(v, page);
          }}
          close={() => show("")}
        />
      )}
      {modal !== "search" &&
        modal !== "library" &&
        modal !== "versions" &&
        modal !== "import" &&
        modal !== "timeline" &&
        modal !== "masters" &&
        modal !== "sorter" &&
        modal !== "gallery" &&
        modal !== "data" &&
        (modal || busy) && (
          <div className="overlay" onClick={() => show("")}>
            <section onClick={(a) => a.stopPropagation()}>
              {!busy && (
                <button style={{ float: "right" }} onClick={() => show("")}>
                  <X />
                </button>
              )}
              {busy ? (
                reading ? (
                  "PowerPoint を読み込み中…"
                ) : (
                  "PowerPoint を作成中…"
                )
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
  const source = await lastOpened().catch(() => undefined);
  createRoot(document.getElementById("root")!).render(
    <App initial={source?.deck ?? example()} source={source} />,
  );
}
init();
