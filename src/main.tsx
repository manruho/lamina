import { Slider } from "./Slider";
import { Questions } from "./DeskTools";
import { CompareImages } from "./CompareImages";
import { Derivation } from "./Derivation";
import { Notebook } from "./Notebook";
import { CellDiff, CellDialog, refreshCells } from "./CellLinks";
import { FontOptions } from "./FontOptions";
import {
  route,
  hit,
  isNode,
  hasText,
  connect,
  edge,
  diagram,
  textColor,
} from "./diagram";
import { Outline, Graphics, ColorReplace } from "./OfficeTools";
import { ReplaceFonts, BulkSlides } from "./BulkTools";
import { Handouts } from "./Handouts";
import { InkDialog, inkImage } from "./Ink";
import { MediaDialog, Playback } from "./Media";
import { SimulationEditor } from "./SimulationEditor";
import { Fragment } from "react";
import {
  Comments,
  FooterDialog,
  Sections,
  Shows,
  TimingDialog,
} from "./DeckTools";
import { ShareCopy } from "./ShareCopy";
import { PhotoLab } from "./PhotoLab";
import { PictureEditor } from "./PictureEditor";
import { IconLibrary } from "./IconLibrary";
import { ActionButton, ThumbnailIndex } from "./NavigationTools";
import { LinkBox } from "./LinkBox";
import * as I from "lucide-react";
import { Ribbon } from "./Ribbon";
import { Commands, type Command } from "./Commands";
import { copyStyle, paragraph } from "./formatting";
import { effects, transitions, transitionKey } from "./effects";
import { EffectGallery } from "./EffectGallery";
import { Timeline, EffectSelect } from "./Timeline";
import {
  appendMotion,
  setEffect,
  timing,
  copyMotion,
  track,
  replaceTrack,
} from "./motion";
import { Sparkles } from "lucide-react";
import { Masters, masterFields } from "./MasterDialog";
import {
  background,
  compose,
  composed,
  field,
  insertPages,
  resizePage,
  selectedShows,
  subset,
} from "./masters";
import { PanelsLeftBottom, Hash, LetterText, Check, Eye } from "lucide-react";
import { SearchDialog } from "./Search";
import { References } from "./References";
import { Preflight } from "./Preflight";
import { Sorter } from "./Sorter";
import { Search, LayoutGrid } from "lucide-react";
import Papa from "papaparse";

import {
  Blocks,
  CodeOptions,
  markdownSlides,
  label as makeLabel,
} from "./Blocks";
import { renumber, citationOrder } from "./numbering";
import { bibliography } from "./bibliography";
import { Talks, mainSlide, talkDeck } from "./Talks";
import {
  papers,
  printStyles,
  printPDF,
  saveHTML,
  saveJson,
  readJson,
} from "./publish";
import { Figure } from "./Figure";
import { MacroEditor } from "./MacroEditor";
import { PaperImport } from "./PaperImport";
import "./lab.css";
import { TexEntry } from "./TexEntry";
import {
  MacroContext,
  FormulaEditor,
  inlinePattern,
  standaloneTex,
  equationItem,
} from "./Formula";
import { ImportDialog } from "./ImportDialog";
import { type ImportResult } from "./pptx";
import { shapes, type Preset } from "./shapes";
import { patchItem, format, segments } from "./runs";
import { Import } from "lucide-react";
import { Presenter, openConsole } from "./Presenter";
import { MonitorPlay } from "lucide-react";
import { Gallery } from "./Gallery";
import { contrastingText, palettes, themed, themeNames } from "./themes";
import { PanelsTopLeft } from "lucide-react";
import { editablePptx, exportImage } from "./files";
import { DataEditor, SwitchType, sample } from "./Data";
import {
  useMemo,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  type PointerEvent as PE,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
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
  uid,
  layout,
  item,
  slide,
  slideHeading,
  blue,
  ink,
} from "./model";
import { example } from "./sample";
import { style, Visual, Render } from "./Visual";
import { pack, download, unpack, powerPoint, valid } from "./files";
import {
  arrange,
  bounds,
  cloneSet,
  placeInSpace,
  expand,
  frame,
  locked,
  resize,
  rotated,
  snapAxis,
  spaceSnap,
  type EqualGap,
  type Box,
} from "./geometry";
import { Align, SelectionBar, LayersPanel, namesByKind } from "./Arrange";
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
import "./workbench.css";
import "./workspace.css";
import "./simulation.css";
import { EditorDialog } from "./EditorDialog";
import "./dialogs.css";
import "./powerRibbon.css";
import "./codeEditor.css";
import { codeKey } from "./CodeEditor";

type Snap = { d: Deck; n: number };
type Link = { handle: FileSystemFileHandle; stamp: number };
const pickerOptions: FilePickerOptions = {
  types: [
    { description: "Lamina", accept: { "application/zip": [".lamina"] } },
  ],
};

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

// The ribbon scrolls horizontally. Keep the menu outside its clipping area.
function positionMenu(menu: HTMLDivElement | null) {
  const trigger = menu?.previousElementSibling;
  if (!menu || !trigger) return;
  const band = menu.closest(".rBand");
  const alignRight = !!menu.closest(".export");
  const place = () => {
    const rect = trigger.getBoundingClientRect();
    const top = rect.bottom + 3;
    const left = alignRight ? rect.right - menu.offsetWidth : rect.left;
    menu.style.left = clamp(left, 5, innerWidth - menu.offsetWidth - 5) + "px";
    menu.style.top = top + "px";
    menu.style.maxHeight = Math.max(0, innerHeight - top - 5) + "px";
  };
  place();
  band?.addEventListener("scroll", place);
  window.addEventListener("resize", place);
  return () => {
    band?.removeEventListener("scroll", place);
    window.removeEventListener("resize", place);
  };
}
function Papers({ deck }: { deck: Deck }) {
  return (
    <MacroContext value={deck.macros ?? ""}>
      {deck.slides.map((v, i) => (
        <div
          key={v.id}
          className="paper"
          style={{ width: deck.width, background: v.bg }}
        >
          <Render s={compose(deck, i)} />
        </div>
      ))}
    </MacroContext>
  );
}

// HTML omits skipped slides. Render its own numbering and bibliography so hidden
// sources never appear in the shared file or change the print preview.
async function exportHTML(d: Deck) {
  const visible = renumber({ ...d, slides: d.slides.filter((s) => !s.skip) });
  if (!visible.slides.length) throw Error("表示するページがありません");
  const refs = bibliography(
    citationOrder(visible),
    d.width,
    palettes[d.palette ?? 0],
    true,
  );
  const deck = { ...visible, slides: [...visible.slides, ...refs] };
  const container = document.createElement("div");
  const root = createRoot(container);
  try {
    flushSync(() => root.render(<Papers deck={deck} />));
    await saveHTML(deck, container);
  } finally {
    root.unmount();
  }
}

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
  const [snap, update] = useState<Snap>(() => ({ d: renumber(initial), n: 0 }));
  const [masterId, setMaster] = useState("");
  const [ghost, see] = useState(true);
  const { d, n } = snap,
    master = d.masters?.find((m) => m.id === masterId),
    page = d.slides[n],
    s = master ?? page,
    W = d.width;
  // Measuring the bibliography forces layout. Reuse its pages while dragging or typing.
  const citations = JSON.stringify(citationOrder(d));
  const references = useMemo(() => {
    try {
      return {
        pages: bibliography(
          JSON.parse(citations),
          W,
          palettes[d.palette ?? 0],
          true,
        ),
      };
    } catch (err) {
      return { pages: [], error: String(err) };
    }
  }, [citations, W, d.palette]);
  const output = {
    deck: references.pages.length
      ? { ...d, slides: [...d.slides, ...references.pages] }
      : d,
    error: references.error,
  };
  const [talk, setTalk] = useState<Deck>();
  const [showIndex, setShowIndex] = useState(0);
  const cues = timing(s).byId;
  const [ids, select] = useState<string[]>([]),
    chosen = s.items.filter((e) => ids.includes(e.id)),
    movable = chosen.filter((t) => !t.from),
    e = chosen.at(-1);
  const [editing, edit] = useState(""),
    [menu, toggle] = useState(""),
    [modal, show] = useState(""),
    [toast, say] = useState("");
  const [saved, status] = useState("保存中"),
    [zoom, magnify] = useState(1),
    [fit, scale] = useState(0.6),
    [grid, showGrid] = useState(false),
    [notes, note] = useState(innerWidth > 1000 && innerHeight >= 720),
    [side, panel] = useState(false);
  const [backup, folder] = useState<FileSystemDirectoryHandle | null>(null);
  const [backupStatus, report] = useState("");
  const [present, play] = useState(false),
    [busy, wait] = useState(false);
  const [tab, setTab] = useState("ホーム");
  const [outline, setOutline] = useState(false);
  const [panes, setPanes] = useState<{
    side: boolean;
    rail: boolean;
    notes: boolean;
  }>();
  function toggleFocus() {
    panel(panes?.side ?? false);
    film(panes?.rail ?? false);
    note(panes?.notes ?? false);
    setPanes(panes ? undefined : { side, rail, notes });
  }
  const [ruler, rulers] = useState(false),
    [centers, center] = useState(false),
    [rail, film] = useState(true);
  const [baseText] = useState(() => item("text", 0, 0, 0, 0, "", 40));
  const [textStyle, defaults] = useState<Partial<Item>>({});
  const defaultInk = contrastingText(page.bg, palettes[d.palette ?? 0][1]);
  const nextText = {
    ...baseText,
    ...textStyle,
    color: textStyle.color ?? defaultInk,
  };
  const [painter, paint] = useState<{ source: Item; motion: boolean }>();
  const [context, anchorAt] = useState({ x: 0, y: 0 });
  const clip = useRef<{ items?: Item[]; deck?: Deck; text?: string }>({});
  const [wire, drawWire] = useState<{
    source: Item;
    x: number;
    y: number;
    target?: Item;
  }>();
  const selectedRun =
    chosen.length === 1 &&
    e &&
    hasText(e) &&
    range?.id === e.id &&
    range.end <= e.value.length
      ? segments(e).find((v) => v.start <= range.start && v.end > range.start)
      : undefined;
  const current = e
    ? {
        ...e,
        ...selectedRun,
        ...(isNode(e)
          ? { color: e.color, labelColor: selectedRun?.color ?? e.labelColor }
          : {}),
      }
    : nextText;
  function styleNow(a: Partial<Item>) {
    if (!e) {
      defaults({ ...textStyle, ...a });
      return;
    }
    if (
      selectedRun &&
      range &&
      !(range.start === 0 && range.end === e.value.length && "runs" in a)
    ) {
      const { size, bold, italic, underline, strike, script, highlight } = a;
      const color = isNode(e) ? a.labelColor : a.color;
      const marks = Object.fromEntries(
        Object.entries({
          size,
          color,
          bold,
          italic,
          underline,
          strike,
          script,
          highlight,
        }).filter(([, v]) => v !== undefined),
      );
      if (Object.keys(marks).length) {
        modify({ runs: format(e, range.start, range.end, marks) });
        return;
      }
    }
    modify(a);
  }
  function doList(k: string) {
    change({
      items: s.items.map((v) =>
        ids.includes(v.id) && hasText(v)
          ? paragraph(
              v,
              k,
              range?.id === v.id ? range.start : 0,
              range?.id === v.id ? range.end : v.value.length,
            )
          : v,
      ),
    });
    highlight(undefined);
  }
  function applyPalette(index: number) {
    const apply = (v: Slide) =>
      themed(v, palettes[index], palettes[d.palette ?? 0]);
    commit({
      ...d,
      palette: index,
      masters: d.masters?.map(apply),
      slides: d.slides.map(apply),
    });
  }
  function theme(index: number) {
    applyPalette(index);
    defaults({ ...textStyle, color: undefined });
  }
  const type = "application/x-lamina-selection";
  function withConnections(items: Item[], selection: string[]) {
    const keys = new Set(selection);
    return items.filter(
      (t) =>
        keys.has(t.id) ||
        (t.from && t.to && keys.has(t.from) && keys.has(t.to)),
    );
  }
  function writeSelection(ev: ClipboardEvent) {
    const page = e ? { ...slide(), items: withConnections(s.items, ids) } : s;
    clip.current = e
      ? { items: withConnections(s.items, ids) }
      : { deck: subset(d, [page]) };
    const text = page.items
      .filter(
        (t) =>
          ["text", "rect", "ellipse", "math", "table", "chart"].includes(
            t.kind,
          ) && !t.hidden,
      )
      .map((t) => t.value)
      .join("\n");
    ev.clipboardData!.setData(
      type,
      JSON.stringify({
        page,
        width: W,
        paper: d.paper,
        macros: d.macros,
        whole: !e,
        masters: e ? undefined : subset(d, [page]).masters,
      }),
    );
    clip.current.text = text || d.title;
    ev.clipboardData!.setData("text/plain", text || d.title);
    ev.preventDefault();
  }
  function storeClip(cut = false) {
    let written = false;
    const transfer = (ev: ClipboardEvent) => {
      if (!ev.clipboardData) return;
      ev.stopImmediatePropagation();
      writeSelection(ev);
      written = true;
    };
    document.addEventListener("copy", transfer, true);
    try {
      document.execCommand("copy");
    } catch {
    } finally {
      document.removeEventListener("copy", transfer, true);
    }
    if (!written) {
      clip.current = e
        ? { items: withConnections(s.items, ids) }
        : { deck: subset(d, [page]) };
      if (cut) return say("Ctrl / ⌘ + X で切り取り");
    }
    if (cut) e ? remove() : removeSlide();
    else say(e ? "オブジェクトをコピーしました" : "スライドをコピーしました");
  }
  async function pasteClip() {
    const data = clip.current;
    function local() {
      if (data.items) return paste(data.items);
      if (data.deck) return importDeck(data.deck, true);
      say("Ctrl / ⌘ + V で貼り付け");
    }
    if (!data.text && (data.items || data.deck)) return local();

    const token = session.current;
    try {
      const entries = await navigator.clipboard.read();
      if (token !== session.current || latest.current.snap !== snap) return;
      for (const entry of entries) {
        const image = entry.types.find((v) => v.startsWith("image/"));
        if (image) {
          const blob = await entry.getType(image);
          if (token === session.current)
            picture(new File([blob], "image", { type: image }));
          return;
        }
        if (entry.types.includes("text/plain")) {
          const value = await (await entry.getType("text/plain")).text();
          if (token === session.current && latest.current.snap === snap) {
            if (value === data.text) return local();
            if (pasteEquation(value)) return;
            const tabular = value.includes("\t");
            insert(
              tabular ? "table" : "text",
              tabular
                ? Papa.unparse(
                    Papa.parse<string[]>(value, { delimiter: "\t" }).data,
                  )
                : value,
            );
          }
          return;
        }
      }
    } catch {}
    if (token === session.current && latest.current.snap === snap) local();
  }
  function shiftSlide(dir: number) {
    const slides = d.slides.slice();
    slides.splice(n + dir, 0, ...slides.splice(n, 1));
    commit({ ...d, slides }, n + dir);
    clear();
  }
  function extreme(front: boolean) {
    const rest = s.items.filter((v) => !ids.includes(v.id));
    change({ items: front ? [...rest, ...chosen] : [...chosen, ...rest] });
  }
  function props() {
    panel(true);
    setLayers(false);
  }
  function slideChange(a: Partial<Slide>, all = false) {
    if (all) commit({ ...d, slides: d.slides.map((v) => ({ ...v, ...a })) });
    else change(a);
  }
  const Z = fit * zoom;
  const [layers, setLayers] = useState(false);
  const [widePanel, setWidePanel] = useState(false);
  const inspector = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!layers) inspector.current?.scrollTo(0, 0);
  }, [e?.id, layers]);
  const [guides, guide] = useState<{
    x?: number;
    y?: number;
    gaps?: EqualGap[];
  }>({});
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
      copy?: boolean;
      original?: Item[];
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
    if (newD.shows && newD.slides.length < d.slides.length) {
      newD = { ...newD, shows: selectedShows(newD, newD.slides) };
    }
    update({ d: renumber(refreshCells(newD, d)), n: index });
  }
  function clear() {
    drawWire(undefined);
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
    if (a.items) a = { ...a, items: route(a.items) };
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
    if (
      ids.length > 1 &&
      (("runs" in a && a.runs) || "kind" in a || "value" in a)
    )
      return;

    change(
      {
        items: s.items.map((t) =>
          ids.includes(t.id) && !(t.from && ("w" in a || "h" in a))
            ? patchItem(t, a)
            : t,
        ),
      },
      tag,
    );
  }
  function selectedText(id: string, el: HTMLTextAreaElement) {
    const { selectionStart: start, selectionEnd: end } = el;
    highlight(start !== end ? { id, start, end } : undefined);
  }
  function textKeyDown(ev: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e?.language) return codeKey(ev, e.language);
    if (
      e &&
      !ev.nativeEvent.isComposing &&
      ev.altKey &&
      (ev.code === "Equal" || ev.key === "=") &&
      !ev.ctrlKey &&
      !ev.metaKey &&
      !e.language &&
      e.inlineTex !== false
    ) {
      ev.preventDefault();
      const field = ev.currentTarget;
      const { selectionStart: start, selectionEnd: end, value } = field;
      const inline = "\\(" + value.slice(start, end) + "\\)";
      modify({ value: value.slice(0, start) + inline + value.slice(end) });
      requestAnimationFrame(() => field.setSelectionRange(start + 2, end + 2));
      return;
    }
    if (ev.key !== "Enter" || ev.shiftKey || ev.nativeEvent.isComposing) return;
    const el = ev.currentTarget;
    const { value, selectionStart: pos, selectionEnd: end } = el;
    if (pos !== end) return;
    const start = value.lastIndexOf("\n", pos - 1) + 1;
    const prefix = value.slice(start, pos).match(/^([ \t　]*)(• |(\d+)\. )/);
    if (!prefix) return;
    ev.preventDefault();
    const empty =
      pos === start + prefix[0].length && (!value[pos] || value[pos] === "\n");
    const next = empty
      ? ""
      : "\n" +
        prefix[1] +
        (prefix[3] ? String(Number(prefix[3]) + 1) + ". " : "• ");
    const at = empty ? start : pos;
    let suffix = value.slice(pos);
    if (prefix[3]) {
      let num = Number(prefix[3]) + (empty ? -1 : 1);
      const lines = suffix.split("\n");
      for (let i = 1; i < lines.length; i++) {
        const m = lines[i].match(/^([ \t　]*)(\d+)\. /);
        if (!m || m[1].length < prefix[1].length) break;
        if (m[1] !== prefix[1]) continue;
        lines[i] = m[1] + ++num + ". " + lines[i].slice(m[0].length);
      }
      suffix = lines.join("\n");
    }
    const output = value.slice(0, at) + next + suffix;
    modify({ value: output }, e?.id);
    requestAnimationFrame(() => {
      if (document.activeElement === el)
        el.setSelectionRange(at + next.length, at + next.length);
    });
  }
  function rangeTools(t: Item) {
    if (!range || range.id !== t.id || !hasText(t)) return null;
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
  function extendNode(t: Item) {
    const next = {
      ...cloneSet([t])[0],
      value: "テキスト",
      runs: undefined,
      group: undefined,
      animation: undefined,
      followUps: undefined,
      link: undefined,
    };
    const candidates = [
      [1, 0],
      [0, 1],
      [0, -1],
      [-1, 0],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];
    for (const [dx, dy] of candidates) {
      next.x = t.x + dx * (t.w + 72);
      next.y = t.y + dy * (t.h + 64);
      const b = rotated(next);
      if (b.x < 0 || b.y < 0 || b.x + b.w > W || b.y + b.h > 720) continue;
      if (
        s.items.some((other) => {
          if (
            other.hidden ||
            other.from ||
            other.kind === "wave" ||
            other.w * other.h > W * 720 * 0.9
          )
            return false;
          const a = rotated(other);
          return (
            b.x < a.x + a.w &&
            b.x + b.w > a.x &&
            b.y < a.y + a.h &&
            b.y + b.h > a.y
          );
        })
      )
        continue;
      add(connect(t, next), next);
      select([next.id]);
      edit(next.id);
      setTab("ホーム");
      return;
    }
    say("周囲に図形を追加できる余白がありません");
  }
  function fitsResearchImages(entries: Item[] | Slide[], replaced?: Item) {
    const bytes = (value: Deck | Item | Slide) =>
      new Blob([JSON.stringify(value)]).size;
    let size = bytes(d) - (replaced ? bytes(replaced) : 0);
    for (const entry of entries) {
      size += bytes(entry) + 1;
      if (size > 265000000) {
        say(
          "資料が保存できる容量を超えます。画像の枚数やサイズを減らしてください",
        );
        return false;
      }
    }
    return true;
  }
  function placeObjects(...items: Item[]) {
    add(...placeInSpace(items, s.items, W));
  }
  function pasteEquation(text: string) {
    const value = standaloneTex(text);
    if (!value) return false;
    add(placeWithInk(equationItem(value, W, d.macros)));
    return true;
  }
  function placeWithInk(source: Item) {
    return withInk(placeInSpace([source], s.items, W)[0]);
  }
  function withInk(obj: Item) {
    // Sample the fill behind the start of the first line, or the centered equation.
    const equation = obj.kind === "math";
    const textStart = {
      left: obj.size / 2,
      center: obj.w / 2,
      right: obj.w - obj.size / 2,
    };
    const point = {
      x: obj.x + (equation ? obj.w / 2 : textStart[obj.align]),
      y:
        obj.y +
        (equation ? obj.h / 2 : (obj.size * (obj.lineHeight ?? 1.4)) / 2),
    };
    const layers = master ? s.items : compose(d, n).items;
    const fills = layers.filter((t) => !t.noFill && hit(t, point));
    const color = contrastingText(page.bg, palettes[d.palette ?? 0][1], fills);
    return { ...obj, color: equation ? color : (textStyle.color ?? color) };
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
      palettes[d.palette ?? 0][k === "table" ? 1 : 0],
    );
    if (k === "text") Object.assign(obj, copyStyle(nextText));
    if (isNode(obj)) Object.assign(obj, { align: "center", size: 32 });
    if (preset) obj.preset = preset;
    if (k === "text" || k === "math") add(placeWithInk(obj));
    else placeObjects(obj);
    if (["table", "chart", "math"].includes(k)) panel(true);
    if (k === "text") {
      edit(obj.id);
      highlight(undefined);
    }
  }
  const session = useRef(0);
  const dataSources = useRef(new Map<string, FileSystemFileHandle>());
  const saving = useRef(false);
  function newDeck(v: Deck, l: Link | null = null, existing?: DocumentRef) {
    setMaster("");
    paint(undefined);
    setTab("ホーム");
    defaults({});
    writer.current = new Writer(existing);
    session.current++;
    dataSources.current.clear();
    folder(null);
    link.current = l;
    past.current = [];
    future.current = [];
    clear();
    show("");
    magnify(1);
    update({ d: renumber(v), n: 0 });
  }
  function importDeck(data: Deck, insert: boolean) {
    preview(undefined);
    if (!insert) return newDeck(data);
    try {
      commit(insertPages(d, n, data), n + 1);
    } catch (error) {
      show("");
      say((error as Error).message);
      return;
    }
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
      if (/\.md$/i.test(file.name)) {
        const deck = blank();
        const slides = markdownSlides(await file.text(), deck.width);
        if (!slides.length) throw Error("empty");
        return newDeck({ ...deck, title: file.name.slice(0, -3), slides });
      }
      if (/\.json$/i.test(file.name)) return newDeck(await readJson(file));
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
            accept: {
              "application/zip": [".lamina", ".pptx"],
              "application/json": [".json"],
              "text/markdown": [".md"],
            },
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
  useEffect(() => {
    const el = stage.current!;
    function wheel(ev: WheelEvent) {
      if (!ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      magnify((z) => clamp(z + (ev.deltaY < 0 ? 0.1 : -0.1), 0.4, 2));
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);
  const desk = useRef<Window | null>(null);
  const recording = useRef<{
    id: string;
    start: number;
    times: Map<string, number>;
  } | null>(null);
  function record() {
    const r = recording.current;
    if (r)
      r.times.set(
        r.id,
        (r.times.get(r.id) ?? 0) + (performance.now() - r.start) / 1000,
      );
  }
  const [timingRehearsal, rehearse] = useState(false);
  function start(
    withNotes = false,
    first = false,
    mode?: "practice" | "timings" | string[],
  ) {
    const order = Array.isArray(mode) ? mode : undefined;
    const index = order
      ? d.slides.findIndex((v) => v.id === order[0] && !v.skip)
      : d.slides.findIndex(
          (v, i) => mainSlide(v, d.minutes) && (first || i >= n),
        );
    const fallback = order
      ? index
      : d.slides.findIndex((v) => mainSlide(v, d.minutes));
    if (fallback < 0)
      return say(
        "発表できるスライドがありません。発表プランと非表示設定を確認してください",
      );
    const startIndex = index >= 0 ? index : fallback;
    let talk: Deck;
    try {
      if (order) {
        const full = composed(d);
        const slides = order.flatMap((id) =>
          full.slides
            .filter((s) => s.id === id && !s.skip)
            .map((s) => ({ ...s, appendix: false })),
        );
        talk = { ...full, slides };
      } else talk = talkDeck(d);
    } catch (err) {
      return say(String(err));
    }
    if (withNotes) {
      desk.current = openConsole();
      if (!desk.current)
        return say("発表者ツールを開くにはポップアップを許可してください");
    }
    const id = d.slides[startIndex].id;
    recording.current =
      mode === "practice"
        ? { id, start: performance.now(), times: new Map() }
        : null;
    rehearse(mode === "timings");
    setTalk(talk);
    setShowIndex(talk.slides.findIndex((s) => s.id === id));
    move(startIndex);
    play(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
  function stop() {
    record();
    const r = recording.current;
    recording.current = null;
    if (r) {
      const live = latest.current;
      const deck = live.snap.d;
      live.commit({
        ...deck,
        slides: deck.slides.map((s) => ({ ...s, practice: r.times.get(s.id) })),
      });
      show("talks");
    }
    setTalk(undefined);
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
      writeSelection(ev);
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
          const { page, width, paper, macros, whole, masters } =
            JSON.parse(original);
          if (whole && master) return;
          const deck = {
            ...blank(),
            width,
            paper,
            macros,
            slides: [page],
            masters,
          };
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
        else if (pasteEquation(text)) return ev.preventDefault();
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
          const obj = item("text", W * 0.1, 360 - h / 2, W * 0.8, h, text, 30);
          // Make room for mixed TeX content while keeping plain annotations centered.
          add(inlinePattern().test(text) ? placeWithInk(obj) : withInk(obj));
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
      if (
        ev.isComposing ||
        busy ||
        document.querySelector(".rFlyout:popover-open")
      )
        return;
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
      if (cmd && ev.altKey && k === "m" && !master) {
        ev.preventDefault();
        show("comments");
        return;
      }
      if (cmd && k === "/" && !master) {
        ev.preventDefault();
        show("commands");
        return;
      }
      if (cmd && k === "k" && e && !master) {
        ev.preventDefault();
        show("link");
        return;
      }
      if (
        cmd &&
        e &&
        hasText(e) &&
        !locked(e) &&
        !ev.altKey &&
        (!(ev.target as Element).closest("input,textarea,select") ||
          selectedRun)
      ) {
        const align = ({ l: "left", e: "center", r: "right" } as const)[
          k as "l" | "e" | "r"
        ];
        if (align && !ev.shiftKey) {
          ev.preventDefault();
          styleNow({ align });
          return;
        }
        if (ev.shiftKey && ["Period", "Comma"].includes(ev.code)) {
          ev.preventDefault();
          styleNow({
            size: Math.max(
              1,
              Math.min(5000, current.size + (ev.code === "Period" ? 2 : -2)),
            ),
          });
          return;
        }
      }
      if (cmd && ["b", "i", "u"].includes(k) && range && selectedRun) {
        ev.preventDefault();
        const mark = k === "b" ? "bold" : k === "i" ? "italic" : "underline";
        styleNow({ [mark]: !selectedRun[mark] });
        return;
      }
      if (cmd && (k === "f" || k === "h")) {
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
        if (panes && !ids.length && !editing && !menu) toggleFocus();
        paint(undefined);
        if (master && !ids.length && !editing) setMaster("");
        clear();
        (document.activeElement as HTMLElement)?.blur();
        return;
      }
      if ((ev.target as Element).closest("input,textarea,select")) return;
      if (
        !cmd &&
        !ev.repeat &&
        (ev.altKey ? ev.code === "Equal" || ev.key === "=" : k === "\\")
      ) {
        ev.preventDefault();
        toggle("");
        show(ev.altKey ? "tex" : "texCommand");
        return;
      }
      if (k === "f2" && e?.kind === "math" && !locked(e)) {
        ev.preventDefault();
        select([e.id]);
        show(e.derivation ? "derivation" : "editTex");
        return;
      }
      if (k === "f2" && e && !e.xref && !e.numbered && hasText(e)) {
        ev.preventDefault();
        select([e.id]);
        edit(e.id);
        return;
      }
      if (k === "pagedown" || k === "pageup") {
        ev.preventDefault();
        move(n + (k === "pagedown" ? 1 : -1));
        return;
      }
      if (k === "tab" && e && document.activeElement === document.body) {
        const available = s.items.filter((v) => !v.hidden && !locked(v));
        if (available.length) {
          ev.preventDefault();
          const i = available.indexOf(e);
          select(
            expand(s.items, [
              available[
                (i + (ev.shiftKey ? -1 : 1) + available.length) %
                  available.length
              ].id,
            ]),
          );
          return;
        }
      }

      if (cmd) {
        if (k === "z") history(!ev.shiftKey);
        else if (k === "y") history(false);
        else if (k === "o") open();
        else if (k === "]" && e) layer(1);
        else if (k === "[" && e) layer(-1);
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
        } else if (k === "d")
          e ? paste(withConnections(s.items, ids)) : !master && duplicate();
        else return;
      } else if (k === "delete" || k === "backspace")
        e ? remove() : !master && removeSlide();
      else if (k === "f5") start(false, !ev.shiftKey);
      else if (k.startsWith("arrow")) {
        const step = ev.shiftKey ? 10 : 1;
        const x = k === "arrowleft" ? -step : k === "arrowright" ? step : 0,
          y = k === "arrowup" ? -step : k === "arrowdown" ? step : 0;
        if (e && !movable.length) {
          ev.preventDefault();
          return;
        }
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
    if (painter) {
      const targets = expand(s.items, [t.id]);
      change({
        items: painter.motion
          ? copyMotion(s.items, targets, painter.source)
          : s.items.map((v) =>
              targets.includes(v.id)
                ? patchItem(v, copyStyle(painter.source))
                : v,
            ),
      });
      paint(undefined);
      select(targets);
      return;
    }
    highlight(undefined);
    const group = pick(t.id, ev.shiftKey);
    select(group);
    if (t.from && group.length === 1) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    drag.current = {
      start: snap,
      x: ev.clientX,
      y: ev.clientY,
      mode,
      copy: !mode && (ev.ctrlKey || ev.metaKey),
      moved: false,
      ids: group,
    };
  }
  function moving(ev: PE) {
    if (wire) {
      const p = point(ev);
      drawWire({
        ...wire,
        ...p,
        target: [...s.items]
          .reverse()
          .find((t) => t.id !== wire.source.id && hit(t, p)),
      });
      return;
    }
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
    let original = (
      a.start.d.masters?.find((m) => m.id === master?.id) ?? a.start.d.slides[n]
    ).items;
    if (a.copy && a.ids.length) {
      if (!a.original) {
        const copies = cloneSet(withConnections(original, a.ids));
        a.ids = copies.map((t) => t.id);
        select(a.ids);
        a.original = appendMotion(original, copies);
      }
      original = a.original;
    }
    if (!a.mode && a.ids.length) {
      const r = bounds(
        original.filter((t) => a.ids.includes(t.id)).map(rotated),
      );
      if (grid) {
        dx = Math.round((r.x + dx) / 20) * 20 - r.x;
        dy = Math.round((r.y + dy) / 20) * 20 - r.y;
      } else if (!ev.altKey) {
        const others = original
          .filter(
            (t) =>
              !a.ids.includes(t.id) &&
              !t.hidden &&
              !t.from &&
              t.kind !== "wave",
          )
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
        const lockY = ev.shiftKey && Math.abs(dx) > Math.abs(dy),
          lockX = ev.shiftKey && !lockY;
        const gx = lockX
          ? undefined
          : spaceSnap(
              "x",
              r,
              dx,
              lockY ? 0 : sy.value,
              others,
              sx.guide === undefined ? 5 / Z : Math.abs(dx - sx.value) + 0.001,
            );
        const gy = lockY
          ? undefined
          : spaceSnap(
              "y",
              r,
              lockX ? 0 : sx.value,
              dy,
              others,
              sy.guide === undefined ? 5 / Z : Math.abs(dy - sy.value) + 0.001,
            );
        dx = lockX ? 0 : (gx?.value ?? sx.value);
        dy = lockY ? 0 : (gy?.value ?? sy.value);
        guide({
          x: lockX || gx ? undefined : sx.guide,
          y: lockY || gy ? undefined : sy.guide,
          gaps: [...(gx ? [gx.marker] : []), ...(gy ? [gy.marker] : [])],
        });
      } else guide({});
    }
    if (!a.mode && ev.shiftKey) {
      if (Math.abs(dx) > Math.abs(dy)) dy = 0;
      else dx = 0;
    }
    const items = route(
      original.map((t) => {
        if (!a.ids.includes(t.id)) return t;
        if (a.mode === "rotate") {
          const p = point(ev);
          const angle =
            90 +
            (Math.atan2(p.y - t.y - t.h / 2, p.x - t.x - t.w / 2) * 180) /
              Math.PI;
          return {
            ...t,
            angle: ev.shiftKey
              ? Math.round(angle / 15) * 15
              : Math.round(angle),
          };
        }
        if (a.mode)
          return resize(
            t,
            a.mode,
            dx,
            dy,
            t.kind === "image" || t.kind === "simulation"
              ? !ev.shiftKey
              : ev.shiftKey,
          );
        return { ...t, x: t.x + dx, y: t.y + dy };
      }),
    );
    const moved: Deck = master
      ? {
          ...d,
          masters: d.masters?.map((m) => (m === master ? { ...m, items } : m)),
        }
      : {
          ...d,
          slides: d.slides.map((v, i) => (i === n ? { ...v, items } : v)),
        };
    update({ n, d: a.copy ? renumber(moved) : moved });
  }
  function insertTools() {
    return (
      <>
        {" "}
        {master ? (
          <button title="マスター一覧" onClick={() => show("masters")}>
            <PanelsLeftBottom />
            マスター
          </button>
        ) : (
          <button title="テンプレート" onClick={() => show("gallery")}>
            <PanelsTopLeft />
            テンプレート
          </button>
        )}
        <button title="テキスト" onClick={() => insert("text", "テキスト")}>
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
        <button title="画像" onClick={() => pic.current?.click()}>
          <Picture />
          画像
        </button>
        <button title="数式" onClick={() => insert("math", "E = mc^2")}>
          <Sigma />
          数式
        </button>
        <button
          title="表"
          onClick={() =>
            insert("table", "項目,測定値,理論値\nA,1.02,1.00\nB,2.01,2.00")
          }
        >
          <Table2 />表
        </button>
        <button title="グラフ" onClick={() => insert("chart", sample)}>
          <ChartColumn />
          グラフ
        </button>
      </>
    );
  }
  function layoutChoices(showNames: boolean) {
    return (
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
              addSlide(themed(slide(layout(j, W)), palettes[d.palette ?? 0]))
            }
          >
            <div className={"layout l" + j}>
              <div />
              <span />
              <span />
            </div>
            {showNames && <span>{name}</span>}
          </button>
        ))}
      </div>
    );
  }
  function drop(id: string, button: ReactNode, children: ReactNode, cls = "") {
    return (
      <div className={"dropdown " + cls}>
        <button
          aria-expanded={menu === id}
          title={id === "shape" ? "図形" : undefined}
          className={menu === id ? "active" : ""}
          onClick={() => toggle(menu === id ? "" : id)}
        >
          {button}
          <ChevronDown size={13} />
        </button>
        {menu === id && (
          <div className="menu" ref={positionMenu} onClick={() => toggle("")}>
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
  async function publish(format: "pdf" | "html") {
    if (format === "pdf" && output.error) return say(output.error);
    try {
      if (format === "pdf") await printPDF();
      else await exportHTML(d);
    } catch {
      say("画像とフォントを読み込めませんでした");
    }
  }
  async function ppt(editable = false) {
    wait(true);
    try {
      if (output.error) throw Error(output.error);
      await (editable ? editablePptx : powerPoint)(output.deck);
    } catch (err) {
      problem(err);
    } finally {
      wait(false);
    }
  }
  const cmd = (
    label: string,
    icon: Command["icon"],
    run: () => void,
    key = "",
    disabled = false,
    active = false,
  ): Command => ({ label, icon, run, key, disabled, active });
  const grouped =
    chosen.length > 1 && chosen.every((v) => v.group && v.group === e?.group);
  const commands: Record<string, Command> = {
    icons: cmd("アイコン", I.LibraryBig, () => show("icons")),
    actionButton: cmd("操作ボタン", I.MousePointerClick, () =>
      show("actionButton"),
    ),
    thumbnailIndex: cmd(
      "サムネイル目次",
      I.GalleryHorizontalEnd,
      () => show("thumbnailIndex"),
      "",
      !!master,
    ),
    outlineView: cmd(
      "アウトライン",
      I.ListTree,
      () => show("outlineView"),
      "",
      !!master,
    ),
    graphics: cmd("図解の作成", I.LayoutDashboard, () => show("graphics")),
    colorReplace: cmd(
      "色の置換",
      I.Pipette,
      () => show("colorReplace"),
      "",
      !!master,
    ),
    bulk: cmd("まとめて作成", I.Images, () => show("bulk")),
    fontReplace: cmd("フォントの置換", I.Replace, () => show("fontReplace")),
    ink: cmd("手描き", I.PenLine, () => show("ink")),
    media: cmd("動画・音声と録音", I.FileVideo, () => show("media")),
    simulation: cmd("シミュレーション", I.Orbit, () => show("simulation")),
    editSimulation: cmd(
      "コードアニメーションを編集",
      I.Braces,
      () => show("editSimulation"),
      "",
      e?.kind !== "simulation" || ids.length !== 1 || locked(e),
    ),
    footer: cmd("日付とフッター", I.PanelBottom, () => show("footer")),
    sections: cmd("セクションと目次", I.ListTree, () => show("sections")),
    comments: cmd(
      "コメント",
      I.MessagesSquare,
      () => show("comments"),
      "Ctrl+Alt+M",
    ),
    rehearsal: cmd("自動送りを記録", I.TimerReset, () =>
      start(false, true, "timings"),
    ),
    shows: cmd("目的別スライドショー", I.ListVideo, () => show("shows")),
    autoTime: cmd("自動送り", I.Timer, () => show("autoTime")),
    figure: cmd(
      e?.diagramSource ? "作図を編集" : "コードから作図",
      I.Workflow,
      () => show("figure"),
      "",
      !!e?.diagramSource && locked(e),
    ),
    questions: cmd(
      "想定質問",
      I.MessageCircleQuestionMark,
      () => show("questions"),
      "",
      !!master,
    ),
    talks: cmd("発表プラン", I.ClipboardClock, () => show("talks")),
    practice: cmd("リハーサル", I.Timer, () => start(false, true, "practice")),
    theorem: cmd(
      "定理・証明",
      I.BookMarked,
      () => show("theorem"),
      "",
      !!master,
    ),
    code: cmd("コード", I.CodeXml, () => {
      placeObjects({
        ...item(
          "text",
          80,
          188,
          W - 160,
          300,
          "def energy(m, c):\n    return m * c**2",
          24,
        ),
        font: "IBM Plex Mono",
        language: "python",
        highlights: "2",
        inlineTex: false,
      });
      props();
    }),
    markdown: cmd("Markdown", I.FileText, () => show("markdown"), "", !!master),
    xref: cmd("相互参照", I.Link2, () => show("xref")),
    number: cmd(
      "自動採番",
      I.Hash,
      () => {
        if (!e) return;
        const target = {
          ...e,
          numberAs: e.kind === "math" ? "式" : e.kind === "table" ? "表" : "図",
        };
        const tag = makeLabel(target, W);
        change({ items: [...s.items.map((t) => (t === e ? target : t)), tag] });
        select([tag.id]);
      },
      "",
      !!master ||
        ids.length !== 1 ||
        !e ||
        !!e.numberAs ||
        !!e.xref ||
        locked(e),
    ),
    macros: cmd("共有マクロ", I.Braces, () => show("macros")),
    chem: cmd("化学式", I.FlaskConical, () =>
      insert("math", "\\ce{2H2 + O2 -> 2H2O}"),
    ),
    references: cmd("文献・引用", I.BookOpen, () => show("references")),
    check: cmd("発表前チェック", I.ListChecks, () => show("check")),
    focus: cmd("集中モード", I.Scan, toggleFocus, "", false, !!panes),
    process: cmd("工程図", I.Workflow, () =>
      add(...diagram("process", W, palettes[d.palette ?? 0][0])),
    ),
    tree: cmd("階層図", I.Network, () =>
      add(...diagram("tree", W, palettes[d.palette ?? 0][0])),
    ),
    cycle: cmd("循環図", I.RefreshCw, () =>
      add(...diagram("cycle", W, palettes[d.palette ?? 0][0])),
    ),
    decision: cmd("分岐図", I.GitFork, () =>
      add(...diagram("decision", W, palettes[d.palette ?? 0][0])),
    ),
    label: cmd(
      "文字を編集",
      I.TextCursorInput,
      () => {
        if (e) {
          select([e.id]);
          edit(e.id);
          setTab("ホーム");
        }
      },
      "F2",
      !e || !hasText(e) || ids.length !== 1,
    ),
    connect: cmd(
      "矢印で接続",
      I.MoveRight,
      () =>
        add(
          connect(
            chosen.find((t) => t.id === ids[0])!,
            chosen.find((t) => t.id === ids[1])!,
          ),
        ),
      "",
      chosen.length !== 2 || !chosen.every(isNode),
    ),
    detach: cmd(
      "接続を解除",
      I.Unlink,
      () => modify({ from: undefined, to: undefined }),
      "",
      !e?.from || chosen.length !== 1,
    ),
    reverse: cmd(
      "向きを反転",
      I.ArrowLeftRight,
      () => {
        if (e)
          modify(
            e.from ? { from: e.to, to: e.from } : { angle: e.angle + 180 },
          );
      },
      "",
      !e || !["arrow", "line"].includes(e.kind) || chosen.length !== 1,
    ),
    paste: cmd("貼り付け", I.ClipboardPaste, pasteClip, "Ctrl V"),
    cut: cmd(
      "切り取り",
      I.Scissors,
      () => storeClip(true),
      "Ctrl X",
      !e && d.slides.length === 1,
    ),
    copy: cmd("コピー", Copy, () => storeClip(), "Ctrl C"),
    paint: cmd(
      "書式コピー",
      I.Paintbrush,
      () =>
        paint(
          (painter && !painter.motion) || !e
            ? undefined
            : { source: e, motion: false },
        ),
      "",
      !e,
      !!painter && !painter.motion,
    ),
    newSlide: cmd("新しいスライド", I.PanelTop, () => addSlide(), "Ctrl M"),
    duplicateSlide: cmd("スライドの複製", I.CopyPlus, duplicate),
    deleteSlide: cmd(
      "スライドの削除",
      Trash2,
      removeSlide,
      "Delete",
      d.slides.length === 1,
    ),
    sorter: cmd("一覧表示", LayoutGrid, () => {
      clear();
      show("sorter");
    }),
    templates: cmd("テンプレート", PanelsTopLeft, () => show("gallery")),
    master: cmd("マスター", PanelsLeftBottom, () => show("masters")),
    find: cmd("検索", Search, () => show("search"), "Ctrl F"),
    replace: cmd("置換", I.Replace, () => show("search"), "Ctrl H"),
    layers: cmd(
      "レイヤー",
      Layers,
      () => {
        panel(true);
        setLayers(!side || !layers);
      },
      "",
      false,
      layers && side,
    ),
    props: cmd(
      "プロパティ",
      SlidersHorizontal,
      () => {
        if (side && !layers) panel(false);
        else props();
      },
      "",
      false,
      side && !layers,
    ),
    grid: cmd(
      "グリッドと吸着",
      Grid2X2,
      () => showGrid(!grid),
      "",
      false,
      grid,
    ),
    guides: cmd(
      "ガイド",
      I.ScanLine,
      () => center(!centers),
      "",
      false,
      centers,
    ),
    ruler: cmd("ルーラー", I.Ruler, () => rulers(!ruler), "", false, ruler),
    thumbs: cmd("サムネイル", I.PanelLeft, () => film(!rail), "", false, rail),
    commands: cmd("操作を検索", Search, () => show("commands"), "Ctrl /"),
    undo: cmd(
      "元に戻す",
      Undo2,
      () => history(),
      "Ctrl Z",
      !past.current.length,
    ),
    redo: cmd(
      "やり直す",
      Redo2,
      () => history(false),
      "Ctrl Y",
      !future.current.length,
    ),
    notes: cmd(
      "発表者ノート",
      StickyNote,
      () => note(!notes),
      "",
      false,
      notes,
    ),
    play: cmd("現在のページから", Play, () => start(), "Shift F5"),
    start: cmd("最初から", I.Presentation, () => start(false, true), "F5"),
    desk: cmd("発表者画面", MonitorPlay, () => start(true)),
    skip: cmd(
      page.skip ? "非表示を解除" : "スライドを非表示",
      page.skip ? Eye : I.EyeOff,
      () => change({ skip: !page.skip }),
      "",
      !page.skip && d.slides.filter((v) => !v.skip).length < 2,
      !!page.skip,
    ),
    previous: cmd("前に移動", I.ArrowUp, () => shiftSlide(-1), "", !n),
    next: cmd(
      "後ろに移動",
      I.ArrowDown,
      () => shiftSlide(1),
      "",
      n === d.slides.length - 1,
    ),
    background: cmd("背景を全ページに", I.PaintBucket, () =>
      slideChange({ bg: page.bg }, true),
    ),
    size: cmd("スライドのサイズ", I.Proportions, () => {
      clear();
      props();
      requestAnimationFrame(() =>
        document.querySelector<HTMLSelectElement>(".props select")?.focus(),
      );
    }),
    applyTransition: cmd("すべてに適用", I.CopyCheck, () =>
      slideChange(
        {
          transition: page.transition,
          transitionDuration: page.transitionDuration,
        },
        true,
      ),
    ),
    fxGallery: cmd("効果一覧", I.LayoutGrid, () => show("fxGallery"), "", !e),
    addFx: cmd(
      "効果を追加",
      I.BadgePlus,
      () => show("addFx"),
      "",
      !e || chosen.some((v) => !v.animation || track(v).at(-1)?.exit),
    ),
    copyFx: cmd(
      "アニメーションのコピー",
      I.Paintbrush,
      () => {
        if (painter?.motion || !e) return paint(undefined);
        paint({ source: e, motion: true });
        say("コピー先のオブジェクトをクリック");
      },
      "",
      !painter?.motion && (!e?.animation || chosen.length !== 1),
      !!painter?.motion,
    ),
    transitionGallery: cmd("切り替え一覧", I.LayoutGrid, () =>
      show("transitionGallery"),
    ),
    timeline: cmd("順序とタイミング", Sparkles, () => show("timeline")),
    removeFx: cmd(
      "効果なし",
      I.Eraser,
      () => change({ items: setEffect(s.items, ids, undefined) }),
      "",
      !e,
    ),
    out: cmd("縮小", I.ZoomOut, () => magnify(Math.max(0.4, zoom - 0.1))),
    in: cmd("拡大", I.ZoomIn, () => magnify(Math.min(2, zoom + 0.1))),
    fit: cmd("全体を表示", Maximize, () => magnify(1)),
    table: cmd("表", Table2, () =>
      insert("table", "項目,測定値,理論値\nA,1.02,1.00\nB,2.01,2.00"),
    ),
    chart: cmd("グラフ", ChartColumn, () => insert("chart", sample)),
    image: cmd("画像", Picture, () => pic.current?.click()),
    text: cmd("テキスト", Type, () => insert("text", "テキスト")),
    derivation: cmd(
      "式変形ステップ",
      I.SquareSigma,
      () => show("derivation"),
      "",
      !!e && locked(e),
    ),
    notebook: cmd(
      "Jupyter",
      I.NotebookTabs,
      () => show("notebook"),
      "",
      !!e && locked(e),
    ),
    cellLink: cmd(
      "数値連携",
      I.Sheet,
      () => show("cellLink"),
      "",
      !!master || (!!e && locked(e)),
    ),
    compareImages: cmd("画像比較", I.GalleryHorizontal, () =>
      show("compareImages"),
    ),
    paperFigure: cmd(
      "論文PDF",
      I.FileScan,
      () => show("paperFigure"),
      "",
      !!master,
    ),
    tex: cmd("TeX 入力", I.SquareFunction, () => show("tex"), "Alt+="),
    math: cmd("数式", Sigma, () => insert("math", "E = mc^2")),
    matrix: cmd("行列", Grid2X2, () =>
      insert("math", String.raw`\begin{pmatrix}a&b\\c&d\end{pmatrix}`),
    ),
    sum: cmd("総和", Sigma, () => insert("math", String.raw`\sum_{i=1}^n x_i`)),
    integral: cmd("積分", I.Inspect, () =>
      insert("math", String.raw`\int_a^b f(x)\,dx`),
    ),
    fraction: cmd("分数", I.Divide, () =>
      insert("math", String.raw`\frac{a}{b}`),
    ),
    stamp: cmd("日付", I.Calendar, () =>
      insert("text", new Date().toLocaleDateString("ja-JP")),
    ),
    link: cmd("リンク", I.Link, () => show("link"), "Ctrl K", !e),
    front: cmd("前面へ", I.BringToFront, () => layer(1), "Ctrl ]", !e),
    back: cmd("背面へ", I.SendToBack, () => layer(-1), "Ctrl [", !e),
    top: cmd("最前面へ", ArrowUpToLine, () => extreme(true), "", !e),
    bottom: cmd("最背面へ", ArrowDownToLine, () => extreme(false), "", !e),
    group: cmd(
      grouped ? "グループの解除" : "グループ",
      grouped ? I.Ungroup : I.Group,
      group,
      "Ctrl G",
      chosen.length < 2,
    ),
    lock: cmd(
      "位置を固定",
      I.Lock,
      () => {
        modify({ locked: true });
        clear();
        panel(true);
        setLayers(true);
      },
      "",
      !e,
    ),
    width: cmd(
      "幅を揃える",
      I.MoveHorizontal,
      () => modify({ w: movable[0].w }),
      "",
      movable.length < 2,
    ),
    height: cmd(
      "高さを揃える",
      I.MoveVertical,
      () => modify({ h: movable[0].h }),
      "",
      movable.length < 2,
    ),
    equal: cmd(
      "同じサイズ",
      I.Scaling,
      () => modify({ w: movable[0].w, h: movable[0].h }),
      "",
      movable.length < 2,
    ),
    rotate: cmd(
      "90° 回転",
      RotateCw,
      () =>
        change({
          items: s.items.map((v) =>
            ids.includes(v.id) ? { ...v, angle: (v.angle + 90) % 360 } : v,
          ),
        }),
      "",
      !movable.length,
    ),
    duplicate: cmd(
      "複製",
      I.CopyPlus,
      () => paste(withConnections(s.items, ids)),
      "Ctrl D",
      !e,
    ),
    remove: cmd("削除", Trash2, remove, "Delete", !e),
    data: cmd(
      "データ編集",
      Table2,
      () => show("data"),
      "",
      chosen.length !== 1 || !e || !["table", "chart"].includes(e.kind),
    ),
    all: cmd(
      "すべて選択",
      I.SquareDashedMousePointer,
      () =>
        select(
          expand(
            s.items,
            s.items.map((v) => v.id),
          ),
        ),
      "Ctrl A",
    ),
    photoLab: cmd(
      "透明色と色調",
      I.Pipette,
      () => show("photoLab"),
      "",
      e?.kind !== "image" || ids.length !== 1 || locked(e) || !!e.diagramSource,
    ),
    crop: cmd(
      "画像を編集",
      I.Crop,
      () => show("crop"),
      "",
      e?.kind !== "image" || ids.length !== 1,
    ),
    flipX: cmd(
      "水平反転",
      I.FlipHorizontal,
      () => modify({ flipX: !e?.flipX }),
      "",
      e?.kind !== "image",
    ),
    flipY: cmd(
      "垂直反転",
      I.FlipVertical,
      () => modify({ flipY: !e?.flipY }),
      "",
      e?.kind !== "image",
    ),
    format: cmd("書式設定", SlidersHorizontal, props),
    save: cmd("保存", Save, () => save(), "Ctrl S"),
    open: cmd("開く", FolderOpen, open, "Ctrl O"),
    shareCopy: cmd("配布用コピー", I.FileCheck2, () => show("shareCopy")),
    handouts: cmd("配布資料と一括出力", I.Printer, () => show("handouts")),
    pdf: cmd("PDF / 印刷", FileDown, () => publish("pdf")),
    ppt: cmd("PowerPoint に書き出し", Download, () => ppt(true)),
    versions: cmd("変更履歴", History, () => show("versions")),
    library: cmd("ライブラリ", I.Library, recent),
  };
  const alignIcons = [
    I.AlignStartVertical,
    I.AlignCenterVertical,
    I.AlignEndVertical,
    I.AlignStartHorizontal,
    I.AlignCenterHorizontal,
    I.AlignEndHorizontal,
    I.AlignHorizontalSpaceAround,
    I.AlignVerticalSpaceAround,
  ];
  [
    "左端に揃える",
    "左右の中央",
    "右端に揃える",
    "上端に揃える",
    "上下の中央",
    "下端に揃える",
    "横方向に等間隔",
    "縦方向に等間隔",
  ].forEach(
    (v, i) =>
      (commands["align" + i] = cmd(
        v,
        alignIcons[i],
        () => change({ items: arrange(s.items, ids, W, i) }),
        "",
        !movable.length || (i > 5 && movable.length < 3),
      )),
  );
  Object.entries(effects).forEach(
    ([k, v]) =>
      (commands["fx" + k] = cmd(
        v + " 効果",
        Sparkles,
        () =>
          change({ items: setEffect(s.items, ids, k as Item["animation"]) }),
        "",
        !e,
      )),
  );
  const deckTools = {
    deck: d,
    n,
    close: () => show(""),
    save: (data: Deck, index = n) => {
      commit(data, index);
      clear();
      show("");
    },
  };
  return (
    <MacroContext value={d.macros ?? ""}>
      <input
        hidden
        ref={openInput}
        type="file"
        accept=".lamina,.pptx,.json,.md"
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
      <main
        className={
          (master ? "masterMode" : "office") + (painter ? " painting" : "")
        }
        inert={present || !!modal || busy}
      >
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
              <img src="./logo.svg" width={30} height={30} alt="" />
              Lamina
            </button>
            <i />
            <div className="quickAccess">
              <button title="保存 (Ctrl S)" onClick={() => save()}>
                <Save />
              </button>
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
            </div>
            <i />
            <input
              aria-label="資料名"
              className="title"
              style={{
                width: Math.min(380, Math.max(110, d.title.length * 14 + 20)),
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
              {saved === "保存中" && <I.Clock3 />}
              {saved === "保存済み" && <I.CheckCheck />}
              {saved.includes("失敗") && <I.AlertCircle />}
              <span>{saved}</span>
            </button>
            <b />
            <button
              className="commandSearch"
              aria-label={commands.commands.label}
              title="操作を検索 (Ctrl /)"
              onClick={commands.commands.run}
            >
              <Search size={16} />
              <span>操作を検索</span>
              <kbd>Ctrl /</kbd>
            </button>
            <b />
            {backup && (
              <button
                className="backupStatus"
                title={backupStatus}
                aria-label={backupStatus}
                onClick={() => show("sync")}
              >
                {backupStatus.includes("失敗") ? (
                  <I.CloudAlert className="error" />
                ) : (
                  <CloudCheck />
                )}
                <span>{backupStatus}</span>
              </button>
            )}
            <button
              className="historyBtn"
              title="変更履歴を表示"
              onClick={() => show("versions")}
            >
              <History />
            </button>
            <button
              className="commentButton"
              title="コメントを開く"
              onClick={commands.comments.run}
            >
              <I.MessageSquare />
            </button>
            <button title="発表者ツール" onClick={() => start(true)}>
              <MonitorPlay />
            </button>
            <i />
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
                {action("配布用コピー", <I.FileCheck2 />, () =>
                  show("shareCopy"),
                )}
                {action("配布資料と一括出力", <I.Printer />, () =>
                  show("handouts"),
                )}
                <hr />
                {action("PDF / 印刷", <FileDown />, () => publish("pdf"))}
                {action("HTML スライド", <I.Globe />, () => publish("html"))}
                {action("JSON（Git 用）", <I.FileJson />, () => saveJson(d))}
                {action("PowerPoint（編集可能）", <Monitor />, () => ppt(true))}
                {action("PowerPoint（画像）", <Monitor />, () => ppt())}
                {action("PNG", <Picture />, () =>
                  exportImage(d, n).catch(problem),
                )}
              </>,
              "export",
            )}
            <button
              className="primary"
              onClick={() => start()}
              title={d.minutes ? d.minutes + "分版" : "発表"}
            >
              <I.Presentation size={16} />
              発表
            </button>
          </header>
        )}
        {master ? (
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
            {insertTools()}
            <b />
            <button
              title="レイヤー"
              className={commands.layers.active ? "active" : ""}
              onClick={commands.layers.run}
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
              className={commands.props.active ? "active" : ""}
              onClick={commands.props.run}
            >
              <SlidersHorizontal />
            </button>
          </nav>
        ) : (
          <Ribbon
            layoutMenu={drop(
              "layout",
              <>
                <I.PanelsTopLeft />
                レイアウト
              </>,
              <>
                <strong>レイアウトから追加</strong>
                {layoutChoices(true)}
              </>,
              "layoutMenu",
            )}
            file={drop(
              "files",
              "ファイル",
              <>
                {action("新規作成", <FilePlus />, () => newDeck(blank()))}
                {action("開く", <FolderOpen />, open, "Ctrl O")}
                {action("PowerPoint を取り込む", <Import />, () =>
                  pptFile.current?.click(),
                )}
                <hr />
                {action("スライドマスター", <PanelsLeftBottom />, () =>
                  show("masters"),
                )}
                {action("文献・引用", <I.BookOpen />, commands.references.run)}
                {action("発表前チェック", <I.ListChecks />, commands.check.run)}
                {action(
                  "検索と置換",
                  <Search />,
                  () => show("search"),
                  "Ctrl F",
                )}
                <hr />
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
            tab={tab}
            setTab={(v) => {
              toggle("");
              setTab(v);
            }}
            d={d}
            s={s}
            target={e}
            multiple={chosen.length > 1}
            current={current}
            commands={commands}
            change={styleNow}
            slideChange={slideChange}
            add={addSlide}
            theme={theme}
            insert={insert}
            list={doList}
          >
            <nav className="quickInsert">
              {insertTools()}
              <button
                title="グリッドと吸着"
                className={grid ? "active" : ""}
                onClick={() => showGrid(!grid)}
              >
                <Grid2X2 />
                グリッド
              </button>
            </nav>
          </Ribbon>
        )}
        <div className="workspace">
          {rail && (
            <aside className="slides">
              <h3>
                {outline ? "アウトライン" : "スライド"}{" "}
                <small>{d.slides.length}</small>
                <b />
                <button
                  className="outlineSwitch"
                  title={outline ? "サムネイルを表示" : "アウトラインを表示"}
                  aria-pressed={outline}
                  onClick={() => setOutline(!outline)}
                >
                  {outline ? <I.GalleryVerticalEnd /> : <I.ListTree />}
                </button>
                <button title="スライドを追加" onClick={() => addSlide()}>
                  <Plus />
                </button>
              </h3>
              <div className={"thumbs" + (outline ? " outlineView" : "")}>
                {d.slides.map((v, j) => (
                  <Fragment key={v.id}>
                    {v.section && (
                      <strong className="sectionTitle" title={v.section}>
                        {v.section}
                      </strong>
                    )}
                    <button
                      key={v.id}
                      ref={(el) => {
                        if (el && j === n)
                          el.scrollIntoView({ block: "nearest" });
                      }}
                      draggable
                      aria-current={j === n ? "page" : undefined}
                      title={slideHeading(v)}
                      onDragStart={() => (dragIndex.current = j)}
                      onDragOver={(a) => a.preventDefault()}
                      onDrop={() => {
                        const slides = d.slides.slice();
                        if (dragIndex.current < 0) return;
                        slides.splice(
                          j,
                          0,
                          ...slides.splice(dragIndex.current, 1),
                        );
                        dragIndex.current = -1;
                        commit({ ...d, slides }, j);
                        clear();
                      }}
                      onContextMenu={(ev) => {
                        if (master) return;
                        ev.preventDefault();
                        move(j);
                        anchorAt({ x: ev.clientX, y: ev.clientY });
                        show("slideMenu");
                      }}
                      className={
                        "thumb " +
                        (j === n ? "current" : "") +
                        (v.skip ? " skipped" : "")
                      }
                      onClick={() => move(j)}
                    >
                      <span>
                        {j + 1}
                        {v.skip && <I.EyeOff size={13} />}
                        {v.comments?.some((t) => !t.resolved) && (
                          <I.MessageSquare size={12} />
                        )}
                      </span>
                      {outline ? (
                        <span className="outlineText">{slideHeading(v)}</span>
                      ) : (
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
                      )}
                    </button>
                  </Fragment>
                ))}
              </div>
            </aside>
          )}
          <section className="center">
            <div
              className="stage"
              onContextMenu={(ev) => {
                if (master || (ev.target as Element).closest("textarea"))
                  return;
                ev.preventDefault();
                const id = (ev.target as Element).closest<HTMLElement>(
                  "[data-item]",
                )?.dataset.item;
                if (!id) clear();
                else if (!ids.includes(id)) select(expand(s.items, [id]));
                anchorAt({ x: ev.clientX, y: ev.clientY });
                show(id ? "objectMenu" : "canvasMenu");
              }}
              ref={stage}
              onPointerDown={selectRect}
              onPointerMove={moving}
              onPointerUp={() => {
                if (wire?.target) add(connect(wire.source, wire.target));
                drawWire(undefined);
                dragEnd();
              }}
              onPointerCancel={() => {
                drawWire(undefined);
                dragEnd();
              }}
              onDragOver={(a) => a.preventDefault()}
              onDrop={(a) => {
                a.preventDefault();
                const f = a.dataTransfer.files[0];
                if (f)
                  /\.(lamina|pptx|json|md)$/i.test(f.name)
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
                  {!master && (page.masterId || d.footer) && (
                    <div className="inherited">
                      <Render s={{ ...page, items: background(d, n) }} />
                    </div>
                  )}
                  {s.items
                    .filter((t) => !t.hidden)
                    .map((t) => (
                      <div
                        key={t.id}
                        data-item={t.id}
                        className={
                          "element " +
                          (wire?.target === t ? "wireTarget " : "") +
                          (ids.includes(t.id) ? "selected" : "")
                        }
                        style={
                          {
                            ...style(t),
                            visibility:
                              modal === "editTex" && e === t
                                ? "hidden"
                                : undefined,
                            pointerEvents: locked(t) ? "none" : undefined,
                            "--unit": 1 / Z,
                          } as React.CSSProperties
                        }
                        onPointerDown={(ev) => begin(ev, t)}
                        onDoubleClick={() => {
                          if (hasText(t) && !t.numbered && !t.xref) {
                            if (isNode(t)) setTab("ホーム");
                            select([t.id]);
                            edit(t.id);
                          } else if (t.kind === "math") {
                            select([t.id]);
                            show(t.derivation ? "derivation" : "editTex");
                          } else if (t.kind === "simulation") {
                            select([t.id]);
                            show("editSimulation");
                          } else if (t.kind === "image") {
                            select([t.id]);
                            show(t.diagramSource ? "figure" : "crop");
                          } else if (["table", "chart"].includes(t.kind)) {
                            select([t.id]);
                            show("data");
                          } else panel(true);
                        }}
                      >
                        {editing === t.id ? (
                          (() => {
                            const editor = (
                              <textarea
                                className={
                                  t.language ? "inlineCode" : undefined
                                }
                                spellCheck={t.language ? false : undefined}
                                onKeyDown={textKeyDown}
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
                            );
                            return isNode(t) ? (
                              <Visual e={t}>{editor}</Visual>
                            ) : (
                              editor
                            );
                          })()
                        ) : (
                          <Visual e={master ? field(t, d, n) : t} />
                        )}
                        {ids.length === 1 &&
                          ids.includes(t.id) &&
                          isNode(t) &&
                          !editing && (
                            <button
                              className="wireStart"
                              title="クリックで図形を追加・ドラッグで接続"
                              onClick={(ev) => {
                                if (!ev.detail) extendNode(t);
                              }}
                              onPointerUp={(ev) => {
                                if (
                                  wire &&
                                  !wire.target &&
                                  ev.currentTarget ===
                                    document
                                      .elementFromPoint(ev.clientX, ev.clientY)
                                      ?.closest("button")
                                ) {
                                  ev.stopPropagation();
                                  drawWire(undefined);
                                  extendNode(t);
                                }
                              }}
                              onPointerDown={(ev) => {
                                ev.stopPropagation();
                                ev.preventDefault();
                                ev.currentTarget.setPointerCapture(
                                  ev.pointerId,
                                );
                                drawWire({ source: t, ...point(ev) });
                              }}
                            >
                              <I.MoveRight />
                            </button>
                          )}
                        {t.link && <I.Link className="linkFlag" size={15} />}
                        {!master && t.animation && (
                          <span className="animationOrder">
                            {cues.get(t.id)?.click || "▶"}
                          </span>
                        )}
                        {ids.includes(t.id) &&
                          ids.length === 1 &&
                          !t.from &&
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
                  {wire && (
                    <svg className="wirePreview" width={W} height={720}>
                      <line
                        x1={edge(wire.source, wire).x}
                        y1={edge(wire.source, wire).y}
                        x2={wire.x}
                        y2={wire.y}
                      />
                      <circle cx={wire.x} cy={wire.y} r={6 / Z} />
                    </svg>
                  )}
                  {master && ghost && (
                    <div className="inherited ghost">
                      <Render s={page} />
                    </div>
                  )}
                </div>
                {centers && <div className="centerLines" />}
                {ruler &&
                  (["x", "y"] as const).map((axis) => (
                    <div
                      className={"measurement " + axis}
                      key={axis}
                      style={{ "--tick": 50 * Z + "px" } as React.CSSProperties}
                    >
                      {Array.from(
                        { length: Math.ceil((axis === "x" ? W : 720) / 100) },
                        (_, i) => (
                          <span key={i}>{i * 100}</span>
                        ),
                      )}
                    </div>
                  ))}
                {guides.gaps?.map(({ axis, starts, gap, cross }) =>
                  starts.map((start, i) => (
                    <div
                      key={axis + i}
                      className={"gapGuide gap-" + axis}
                      style={
                        axis === "x"
                          ? { left: start * Z, top: cross * Z, width: gap * Z }
                          : { left: cross * Z, top: start * Z, height: gap * Z }
                      }
                    >
                      <span>{+gap.toFixed(1)}</span>
                    </div>
                  )),
                )}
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
                {box && !editing && !marquee && modal !== "editTex" && (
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
                      copy={() => paste(withConnections(s.items, ids))}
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
                aria-label="発表者ノート"
                className="notes"
                placeholder="発表者ノートを入力…"
                value={s.notes}
                onChange={(a) => change({ notes: a.target.value }, "note")}
              />
            )}
          </section>
          {side && (
            <aside
              ref={inspector}
              className={widePanel ? "props widePanel" : "props"}
            >
              <h3>
                <SlidersHorizontal size={16} />
                {ids.length > 1
                  ? ids.length + " 件を選択"
                  : e
                    ? e.language
                      ? "コード"
                      : namesByKind[e.kind]
                    : master
                      ? "マスター"
                      : "スライド設定"}
                <b />
                <button
                  title={widePanel ? "パネルを縮める" : "パネルを広げる"}
                  onClick={() => setWidePanel(!widePanel)}
                >
                  {widePanel ? (
                    <I.Minimize2 size={16} />
                  ) : (
                    <I.Maximize2 size={16} />
                  )}
                </button>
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
                    <div className="row">
                      <strong>テーマ</strong>
                      <span>{themeNames[d.palette ?? 0]}</span>
                    </div>
                    <div className="themes" role="group" aria-label="テーマ">
                      {palettes.map((colors, index) => (
                        <button
                          key={index}
                          title={themeNames[index]}
                          aria-pressed={index === (d.palette ?? 0)}
                          style={{
                            background: colors[2],
                            borderBottomColor: colors[0],
                            color: colors[1],
                          }}
                          onClick={() => applyPalette(index)}
                        >
                          {index === (d.palette ?? 0) && <Check size={14} />}
                        </button>
                      ))}
                    </div>
                    <label htmlFor="paperSize">用紙サイズ</label>
                    <select
                      id="paperSize"
                      value={d.paper ?? W}
                      onChange={(a) => {
                        const paper = Object.hasOwn(papers, a.target.value)
                          ? (a.target.value as Deck["paper"])
                          : undefined;
                        const width = paper ? 1018 : +a.target.value,
                          r = width / W;
                        commit({
                          ...d,
                          paper,
                          width,
                          slides: d.slides.map((v) => resizePage(v, r)),
                          masters: d.masters?.map((v) => resizePage(v, r)),
                        });
                      }}
                    >
                      <option value="1280">ワイド（16:9）</option>
                      <option value="960">標準（4:3）</option>
                      {Object.keys(papers).map((size) => (
                        <option key={size} value={size}>
                          {size} 横（ポスター）
                        </option>
                      ))}
                    </select>
                    <label>背景色</label>
                    {color(s.bg, (bg) => change({ bg }, "bg"))}
                    <div className="palette" role="group" aria-label="背景色">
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
                          aria-pressed={s.bg.toLowerCase() === bg}
                          onClick={() => change({ bg })}
                        />
                      ))}
                    </div>
                  </article>
                  <article>
                    <strong>レイアウトから追加</strong>
                    {layoutChoices(false)}
                  </article>
                  <article>
                    <label htmlFor="slideTransition">画面切り替え</label>
                    <select
                      id="slideTransition"
                      value={s.transition}
                      onChange={(a) => change({ transition: a.target.value })}
                    >
                      {["なし", ...Object.values(transitions)].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </article>
                  <article className="slideActions">
                    <button onClick={() => show("timeline")}>
                      <Sparkles />
                      アニメーション
                      <I.ChevronRight />
                    </button>
                    <button
                      className="masterLink"
                      onClick={() => show("masters")}
                    >
                      <PanelsLeftBottom />
                      スライドマスター
                      <I.ChevronRight />
                    </button>
                  </article>
                  <article className="slideActions">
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
                  {e.kind === "simulation" && ids.length === 1 && (
                    <article>
                      <button
                        className="masterLink"
                        disabled={locked(e)}
                        onClick={() => show("editSimulation")}
                      >
                        <I.Braces />
                        コードアニメーションを編集
                      </button>
                    </article>
                  )}
                  {(e.kind === "audio" || e.kind === "video") && (
                    <article>
                      <label>メディアの再生</label>
                      <Playback e={e} change={modify} />
                    </article>
                  )}
                  {e.kind === "image" && ids.length === 1 && (
                    <article>
                      <button
                        className="masterLink"
                        onClick={() => show("crop")}
                      >
                        <I.Crop />
                        画像を編集
                      </button>
                    </article>
                  )}
                  {ids.length === 1 && (e.xref || e.numbered) && (
                    <article>
                      <label>{e.value}</label>
                      <button
                        onClick={() =>
                          modify({
                            xref: undefined,
                            numbered: undefined,
                            citation: undefined,
                          })
                        }
                      >
                        通常のテキストに変換
                      </button>
                    </article>
                  )}
                  {ids.length === 1 &&
                    !e.xref &&
                    !e.numbered &&
                    (hasText(e) || e.kind === "math") && (
                      <article>
                        {e.derivation ? (
                          <button onClick={() => show("derivation")}>
                            式変形を編集
                          </button>
                        ) : e.kind === "math" ? (
                          <FormulaEditor
                            key={e.id}
                            value={e.value}
                            set={(value) => modify({ value }, e.id)}
                          />
                        ) : e.language ? (
                          <CodeOptions key={e.id} t={e} modify={modify} />
                        ) : (
                          <>
                            <label>テキスト</label>
                            <textarea
                              onKeyDown={textKeyDown}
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
                            {isNode(e) && (
                              <>
                                <label>文字色</label>
                                {color(textColor(e), (labelColor) =>
                                  modify({ labelColor }, "label"),
                                )}
                              </>
                            )}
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
                        {hasText(e) && (
                          <select
                            value={e.font}
                            onChange={(a) => modify({ font: a.target.value })}
                          >
                            <FontOptions />
                          </select>
                        )}
                        {num("size", "文字サイズ")}
                        {hasText(e) && (
                          <div className="row">
                            <button
                              title="太字"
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
                              onClick={() =>
                                modify({ underline: !e.underline })
                              }
                            >
                              <Underline />
                            </button>
                            {(["left", "center", "right"] as const).map(
                              (align, i) => (
                                <button
                                  key={align}
                                  title={["左揃え", "中央揃え", "右揃え"][i]}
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
                  {!!movable.length && (
                    <Align
                      items={movable}
                      run={(i) =>
                        change({ items: arrange(s.items, ids, W, i) })
                      }
                    />
                  )}
                  <article>
                    <strong>外観</strong>
                    {!["image", "wave", "simulation"].includes(e.kind) && (
                      <>
                        <label>カラー</label>
                        {color(e.color, (color) => modify({ color }, "color"))}
                      </>
                    )}
                    {ids.length === 1 && (
                      <>
                        <label className="sliderField">
                          不透明度
                          <Slider
                            aria-label="不透明度"

                            min="0.05"
                            max="1"
                            step=".05"
                            value={e.opacity ?? 1}
                            onChange={(a) =>
                              modify({ opacity: +a.target.value }, "opacity")
                            }
                          />
                          <span>{Math.round((e.opacity ?? 1) * 100)}%</span>
                        </label>
                        {hasText(e) && (
                          <label className="sliderField">
                            文字間隔
                            <Slider
                              aria-label="文字間隔"

                              min={-5}
                              max={20}
                              step={0.5}
                              value={e.spacing ?? 0}
                              onChange={(ev) =>
                                modify(
                                  { spacing: Number(ev.target.value) },
                                  "letterSpacing",
                                )
                              }
                            />
                            <span>{e.spacing ?? 0} px</span>
                          </label>
                        )}
                        {hasText(e) && (
                          <label className="sliderField">
                            行間
                            <Slider
                              aria-label="行間"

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
                            <span>{e.lineHeight ?? 1.4} 倍</span>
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
                          <label className="sliderField">
                            角丸
                            <Slider
                              aria-label="角丸"

                              max={Math.min(e.w, e.h) / 2}
                              value={e.radius ?? 0}
                              onChange={(a) =>
                                modify({ radius: +a.target.value }, "radius")
                              }
                            />
                            <span>{Math.round(e.radius ?? 0)} px</span>
                          </label>
                        )}
                        {["rect", "image", "ellipse"].includes(e.kind) && (
                          <>
                            <label className="sliderField">
                              枠線
                              <Slider
                                aria-label="枠線"

                                max="24"
                                value={e.stroke ?? 0}
                                onChange={(a) =>
                                  modify({ stroke: +a.target.value }, "stroke")
                                }
                              />
                              <span>{e.stroke ?? 0} px</span>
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
                              exit={e.exit}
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
                          <label className="sliderField">
                            線幅
                            <Slider
                              aria-label="線幅"

                              min="1"
                              max="24"
                              value={e.stroke ?? 4}
                              onChange={(a) =>
                                modify({ stroke: +a.target.value }, "stroke")
                              }
                            />
                            <span>{e.stroke ?? 4} px</span>
                          </label>
                        )}
                        {isNode(e) && !e.noFill && (
                          <label className="sliderField">
                            塗りの不透明度
                            <Slider
                              aria-label="塗りの不透明度"

                              min="0"
                              max="1"
                              step=".01"
                              value={e.fillOpacity ?? 1}
                              onChange={(ev) =>
                                modify(
                                  { fillOpacity: +ev.target.value },
                                  "fillOpacity",
                                )
                              }
                            />
                            <span>
                              {Math.round((e.fillOpacity ?? 1) * 100)}%
                            </span>
                          </label>
                        )}
                        {e.from ? (
                          <button onClick={commands.detach.run}>
                            <I.Unlink />
                            接続を解除
                          </button>
                        ) : (
                          <>
                            <strong className="positionTitle">
                              位置とサイズ
                            </strong>
                            <div className="pairs">
                              {num("x", "X")}
                              {num("y", "Y")}
                              {num("w", "幅")}
                              {num("h", "高さ")}
                            </div>
                            {num("angle", "回転 °")}
                          </>
                        )}
                      </>
                    )}
                  </article>
                  <article className="objectActions">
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
                    <button
                      onClick={() => paste(withConnections(s.items, ids))}
                    >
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
          {!master && (
            <button
              title={panes ? "集中モードを終了" : "集中モード"}
              aria-pressed={!!panes}
              className={"focusSwitch" + (panes ? " active" : "")}
              onClick={toggleFocus}
            >
              <I.Scan size={16} />
              {panes ? "集中モードを終了" : "集中モード"}
            </button>
          )}
          <b />
          <button
            title="縮小"
            onClick={() => magnify(Math.max(0.4, zoom - 0.1))}
          >
            <Minus size={16} />
          </button>
          <Slider
            aria-label="表示倍率"
            aria-valuetext={Math.round(zoom * 100) + "%"}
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
      {modal === "figure" && (
        <Figure
          target={e?.diagramSource ? e : undefined}
          close={() => show("")}
          apply={(figure) => {
            if (figure.id === e?.id)
              change({
                items: s.items.map((t) => (t.id === e.id ? figure : t)),
              });
            else placeObjects(figure);
            show("");
          }}
        />
      )}
      {modal === "compareImages" && (
        <CompareImages
          width={W}
          color={defaultInk}
          close={() => show("")}
          save={(items) => {
            if (!fitsResearchImages(items)) return;
            placeObjects(...items);
            show("");
          }}
        />
      )}
      {modal === "paperFigure" && (
        <PaperImport
          width={W}
          color={defaultInk}
          references={d.references ?? []}
          close={() => show("")}
          insert={(items) => {
            if (!fitsResearchImages(items)) return;
            placeObjects(...items);
            show("");
          }}
          create={(pages) => {
            if (!fitsResearchImages(pages)) return;
            commit(
              {
                ...d,
                slides: [
                  ...d.slides.slice(0, n + 1),
                  ...pages,
                  ...d.slides.slice(n + 1),
                ],
              },
              n + 1,
            );
            clear();
            show("");
          }}
        />
      )}
      {modal === "questions" && (
        <Questions
          page={page}
          slides={d.slides}
          close={() => show("")}
          save={(questions) => {
            change({ questions });
            show("");
          }}
        />
      )}
      {modal === "talks" && (
        <Talks
          deck={d}
          close={() => show("")}
          save={(next) => {
            commit(next);
            show("");
          }}
        />
      )}
      {present && talk && (
        <Presenter
          desk={desk.current}
          sourceSlides={d.slides}
          saveInk={(lines) => {
            const images = new Map(
              Object.entries(lines).map(([id, strokes]) => [
                id,
                inkImage(strokes),
              ]),
            );
            function addInk(page: Slide) {
              const image = images.get(page.id);
              return image ? { ...page, items: [...page.items, image] } : page;
            }
            commit({ ...d, slides: d.slides.map(addInk) });
            setTalk({ ...talk, slides: talk.slides.map(addInk) });
            say("書き込みを保存しました");
          }}
          rehearse={
            timingRehearsal
              ? (times) => {
                  commit({
                    ...d,
                    slides: d.slides.map((v) =>
                      times.has(v.id)
                        ? {
                            ...v,
                            advanceSeconds: undefined,
                            timings: times.get(v.id),
                          }
                        : v,
                    ),
                  });
                  say("リハーサルの時間を保存しました");
                }
              : undefined
          }
          practice={!!recording.current}
          n={showIndex}
          deck={talk}
          move={(i) => {
            record();
            const id = talk.slides[i].id;
            if (recording.current)
              recording.current = {
                ...recording.current,
                id,
                start: performance.now(),
              };
            setShowIndex(i);
            const page = d.slides.findIndex((s) => s.id === id);
            if (page >= 0) move(page);
          }}
          stop={stop}
        />
      )}
      <style>{printStyles(d)}</style>
      <div className="print" data-deck={d.id} data-error={output.error}>
        <Papers deck={output.deck} />
      </div>
      {modal === "shareCopy" && <ShareCopy deck={d} close={() => show("")} />}
      {modal === "handouts" && (
        <Handouts
          deck={d}
          pageCount={output.deck.slides.length}
          close={() => show("")}
          fail={problem}
        />
      )}
      {modal === "ink" && (
        <InkDialog
          width={W}
          slide={compose(d, n)}
          close={() => show("")}
          save={(t) => {
            add(t);
            show("");
          }}
        />
      )}
      {(modal === "simulation" || modal === "editSimulation") && (
        <SimulationEditor
          target={modal === "editSimulation" ? e : undefined}
          width={W}
          close={() => show("")}
          apply={(result) => {
            if (modal === "editSimulation")
              change({
                items: s.items.map((t) => (t.id === result.id ? result : t)),
              });
            else placeObjects(result);
            show("");
          }}
        />
      )}
      {modal === "media" && (
        <MediaDialog
          width={W}
          close={() => show("")}
          insert={(t) => {
            if (new Blob([JSON.stringify(d)]).size + t.value.length > 265000000)
              return say("資料が保存できる容量を超えます");
            add(t);
            show("");
          }}
        />
      )}
      {modal === "footer" && <FooterDialog {...deckTools} />}
      {modal === "icons" && (
        <IconLibrary
          insert={(t) => {
            placeObjects(t);
            show("");
          }}
          close={() => show("")}
        />
      )}
      {modal === "actionButton" && (
        <ActionButton
          insert={(t) => {
            placeObjects(t);
            show("");
          }}
          close={() => show("")}
        />
      )}
      {modal === "thumbnailIndex" && <ThumbnailIndex {...deckTools} />}
      {modal === "outlineView" && <Outline {...deckTools} />}
      {modal === "colorReplace" && <ColorReplace {...deckTools} />}
      {modal === "graphics" && (
        <Graphics
          width={W}
          bg={s.bg}
          source={e && hasText(e) ? e.value : ""}
          palette={d.palette ?? 0}
          close={deckTools.close}
          insert={(items) => {
            add(...items);
            show("");
          }}
        />
      )}
      {modal === "bulk" && <BulkSlides {...deckTools} />}
      {modal === "fontReplace" && <ReplaceFonts {...deckTools} />}
      {modal === "sections" && <Sections {...deckTools} />}
      {modal === "comments" && (
        <Comments
          {...deckTools}
          go={move}
          save={(deck, index) => {
            commit(deck, index);
            clear();
          }}
        />
      )}
      {modal === "shows" && (
        <Shows
          {...deckTools}
          play={(ids) => {
            show("");
            start(false, true, ids);
          }}
        />
      )}
      {modal === "autoTime" && <TimingDialog {...deckTools} />}
      {["markdown", "theorem", "xref"].includes(modal) && (
        <Blocks
          mode={modal}
          deck={d}
          close={() => show("")}
          add={(...items) => {
            placeObjects(...items);
            show("");
          }}
          pages={(pages) => {
            if (!pages.length) return;
            commit(
              {
                ...d,
                slides: [
                  ...d.slides.slice(0, n + 1),
                  ...pages,
                  ...d.slides.slice(n + 1),
                ],
              },
              n + 1,
            );
            clear();
            show("");
          }}
        />
      )}
      {["tex", "texCommand", "editTex"].includes(modal) && paper.current && (
        <TexEntry
          paper={paper.current}
          target={modal === "editTex" ? e : undefined}
          initial={
            modal === "editTex" ? e!.value : modal === "texCommand" ? "\\" : ""
          }
          place={placeWithInk}
          width={W}
          close={() => show("")}
          save={(draft) => {
            if (modal === "editTex") modify(draft);
            else add(draft);
            show("");
          }}
        />
      )}
      {modal === "macros" && (
        <MacroEditor
          initial={d.macros ?? ""}
          close={() => show("")}
          save={(macros) => {
            commit({ ...d, macros });
            show("");
          }}
        />
      )}
      {modal === "check" && (
        <Preflight
          deck={d}
          close={() => show("")}
          go={({ page, target, masterId, notes }) => {
            show("");
            move(page);
            setMaster(masterId ?? "");
            magnify(1);
            if (notes) note(true);
            if (target) {
              const source = masterId
                ? d.masters!.find((v) => v.id === masterId)!
                : d.slides[page];
              select(expand(source.items, [target.id]));
              panel(true);
              setLayers(locked(target));
              setTab("ホーム");
            }
          }}
        />
      )}
      {modal === "references" && (
        <References
          deck={d}
          index={n}
          colors={palettes[d.palette ?? 0]}
          close={() => show("")}
          insert={(t) => add(t)}
          save={(next, index) => {
            commit(next, index);
            if (index !== undefined) clear();
          }}
        />
      )}
      {modal === "derivation" && (
        <Derivation
          width={W}
          target={ids.length === 1 && e?.kind === "math" ? e : undefined}
          close={() => show("")}
          save={(t) => {
            if (t.id === e?.id) modify(t);
            else add(placeWithInk(t));
            show("");
          }}
        />
      )}
      {modal === "notebook" && (
        <Notebook
          width={W}
          target={
            ids.length === 1 &&
            e?.kind === "image" &&
            !e.diagramSource &&
            !e.paperSource
              ? e
              : undefined
          }
          close={() => show("")}
          save={(t) => {
            if (!fitsResearchImages([t], t.id === e?.id ? e : undefined))
              return;
            if (t.id === e?.id) modify(t);
            else placeObjects(t);
            show("");
          }}
        />
      )}
      {modal === "cellLink" && (
        <CellDialog
          deck={d}
          selected={ids.length === 1 ? e : undefined}
          color={defaultInk}
          close={() => show("")}
          save={(t) => {
            if (t.id === e?.id) modify(t);
            else add(placeWithInk(t));
            show("");
          }}
        />
      )}
      {modal === "data" && e && (
        <DataEditor
          changes={(source) => <CellDiff deck={d} source={source} />}
          sources={dataSources.current}
          initial={e}
          close={() => show("")}
          apply={(item) => {
            change({
              items: s.items.map((t) => (t.id === item.id ? item : t)),
            });
            show("");
          }}
        />
      )}
      {["objectMenu", "slideMenu", "canvasMenu", "commands"].includes(
        modal,
      ) && (
        <Commands
          close={() => show("")}
          at={modal === "commands" ? undefined : context}
          items={
            modal === "commands"
              ? Object.values(commands)
              : (modal === "objectMenu"
                  ? "label connect reverse detach cut copy paste duplicate paint link crop data group front back rotate lock timeline format remove"
                  : modal === "slideMenu"
                    ? "newSlide duplicateSlide copy cut paste previous next skip comments sections play deleteSlide"
                    : "paste newSlide text image templates master all grid ruler guides sorter"
                )
                  .split(" ")
                  .map((key) => commands[key])
          }
        />
      )}
      {modal === "photoLab" && e?.kind === "image" && (
        <PhotoLab
          key={e.id}
          source={e}
          close={() => show("")}
          save={(value) => {
            if (
              new Blob([JSON.stringify(d)]).size -
                e.value.length +
                value.length >
              265000000
            )
              return say("資料が保存できる容量を超えます");
            modify({ value });
            show("");
          }}
        />
      )}
      {modal === "crop" && e && (
        <PictureEditor
          source={e}
          close={() => show("")}
          save={(id, changes) => {
            change({
              items: s.items.map((v) =>
                v.id === id ? { ...v, ...changes } : v,
              ),
            });
            select([id]);
            show("");
          }}
        />
      )}
      {modal === "link" && e && (
        <LinkBox
          deck={d}
          target={e}
          close={() => show("")}
          save={(link) => {
            modify({ link });
            show("");
          }}
        />
      )}
      {modal === "transitionGallery" && (
        <EffectGallery
          mode="transition"
          fx={{ animation: transitionKey(s.transition) }}
          close={() => show("")}
          apply={(key) => {
            slideChange({ transition: effects[key] });
            show("");
          }}
        />
      )}
      {(modal === "fxGallery" || modal === "addFx") && e && (
        <EffectGallery
          mode={modal === "addFx" ? "append" : "replace"}
          fx={modal === "fxGallery" ? e : undefined}
          close={() => show("")}
          apply={(animation, exit) => {
            if (modal === "addFx") {
              change({
                items: s.items.map((v) =>
                  ids.includes(v.id)
                    ? replaceTrack(v, [
                        ...track(v),
                        { animation, exit, trigger: "after" },
                      ])
                    : v,
                ),
              });
            } else {
              change({ items: setEffect(s.items, ids, animation, exit) });
            }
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
      {busy && (!modal || modal === "sync" || modal === "conflict") && (
        <div className="overlay">
          <section role="status">
            {reading ? "PowerPoint を読み込み中…" : "PowerPoint を作成中…"}
          </section>
        </div>
      )}
      {!busy && (modal === "sync" || modal === "conflict") && (
        <EditorDialog
          className="saveDialog"
          title={
            modal === "sync"
              ? "同期フォルダを使う"
              : "ファイルが更新されています"
          }
          icon={FolderSync}
          close={() => show("")}
          dismissOnBackdrop
        >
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
            </>
          )}
          <div className="dialogActions">
            <button onClick={() => show("")}>キャンセル</button>
            <button
              className="primary"
              onClick={() => {
                show("");
                save(true);
              }}
            >
              名前を付けて保存
            </button>
          </div>
        </EditorDialog>
      )}
      {toast && <div className="toast">{toast}</div>}
    </MacroContext>
  );
}
async function init() {
  const source = await lastOpened().catch(() => undefined);
  createRoot(document.getElementById("root")!).render(
    <App initial={source?.deck ?? example()} source={source} />,
  );
}
init();
