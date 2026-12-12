import { isNode, edge } from "./diagram";
import { writeParagraphs } from "./drawingText";
import type { Item } from "./model";
const pres = "http://schemas.openxmlformats.org/presentationml/2006/main";
const draw = "http://schemas.openxmlformats.org/drawingml/2006/main";
function site(a: Item, b: Item) {
  const p = edge(a, { x: b.x + b.w / 2, y: b.y + b.h / 2 });
  const x = p.x - a.x - a.w / 2,
    y = p.y - a.y - a.h / 2,
    r = (a.angle * Math.PI) / 180;
  const dx =
    ((x * Math.cos(r) + y * Math.sin(r)) * (a.flipX ? -1 : 1)) /
    Math.max(a.w, 1);
  const dy =
    ((y * Math.cos(r) - x * Math.sin(r)) * (a.flipY ? -1 : 1)) /
    Math.max(a.h, 1);
  const index = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : dy > 0 ? 2 : 0;
  return a.kind === "ellipse" ? index * 2 : index;
}
export function writeDiagram(doc: Document, ids: Element[], items: Item[]) {
  const refs = new Map<string, { id: string; node: Item }>();
  const lines: [Element, Item][] = [];
  for (const id of ids) {
    const match = id.getAttribute("name")?.match(/^LaminaDiagram-(\d+)$/);
    if (!match) continue;
    const t = items[+match[1]],
      sp = id.parentElement!.parentElement!;
    if (t.from && t.to) {
      lines.push([sp, t]);
      continue;
    }
    if (!isNode(t)) continue;
    refs.set(t.id, { id: id.getAttribute("id")!, node: t });
    if (!t.value || sp.localName === "pic") continue;
    sp.getElementsByTagNameNS(pres, "txBody")[0]?.remove();
    const body = doc.createElementNS(pres, "p:txBody"),
      props = doc.createElementNS(draw, "a:bodyPr");
    props.setAttribute(
      "anchor",
      t.valign === "top" ? "t" : t.valign === "bottom" ? "b" : "ctr",
    );
    for (const key of ["lIns", "rIns", "tIns", "bIns"])
      props.setAttribute(key, "0");
    body.append(props, doc.createElementNS(draw, "a:lstStyle"));
    writeParagraphs(doc, body, t);
    sp.append(body);
  }
  for (const [sp, t] of lines) {
    const start = refs.get(t.from!),
      end = refs.get(t.to!);
    if (!start || !end) continue;
    const p = (name: string) => doc.createElementNS(pres, "p:" + name);
    const connector = p("cxnSp"),
      nv = p("nvCxnSpPr"),
      properties = p("cNvCxnSpPr");
    for (const [name, ref, other] of [
      ["stCxn", start, end],
      ["endCxn", end, start],
    ] as const) {
      const siteRef = doc.createElementNS(draw, "a:" + name);
      siteRef.setAttribute("id", ref.id);
      siteRef.setAttribute("idx", String(site(ref.node, other.node)));
      properties.append(siteRef);
    }
    nv.append(
      sp.getElementsByTagNameNS(pres, "cNvPr")[0],
      properties,
      p("nvPr"),
    );
    const props = sp.getElementsByTagNameNS(pres, "spPr")[0];
    props
      .getElementsByTagNameNS(draw, "prstGeom")[0]
      ?.setAttribute("prst", "straightConnector1");
    connector.append(nv, props);
    sp.replaceWith(connector);
  }
}
