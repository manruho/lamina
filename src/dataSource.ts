import Papa from "papaparse";

function matrix(value: unknown): string[][] {
  if (Array.isArray(value) && value.length) {
    let data: unknown[][] = [];
    if (value.every(Array.isArray)) data = value;
    else if (
      value.every((v) => v && typeof v === "object" && !Array.isArray(v))
    ) {
      const keys = [...new Set(value.flatMap(Object.keys))];
      if (keys.length > 50) throw Error();
      data = [
        keys,
        ...value.map((row) =>
          keys.map((key) => (Object.hasOwn(row, key) ? row[key] : "")),
        ),
      ];
    }
    if (
      data.length &&
      data.every(
        (r) =>
          r.length &&
          r.every(
            (v) =>
              v == null || ["number", "string", "boolean"].includes(typeof v),
          ),
      )
    )
      return data.map((r) => r.map((v) => String(v ?? "")));
  }
  throw Error();
}

export function readData(text: string, extension: string) {
  if (extension === "json") return matrix(JSON.parse(text));
  if (extension === "tex" || text.includes("\\begin{tabular}")) {
    const body = text.match(
      /\\begin\{tabular\}\s*\{[clr| ]+\}([\s\S]*?)\\end\{tabular\}/,
    )?.[1];
    if (!body || /\\(?:multirow|multicolumn)/.test(body)) throw Error();
    return body
      .replace(/\\(?:toprule|bottomrule|midrule|hline)\b/g, "")
      .split(/\\\\/)
      .filter((row) => row.trim())
      .map((row) =>
        row.split(/(?<!\\)&/).map((v) => v.trim().replace(/\\&/g, "&")),
      );
  }
  return Papa.parse<string[]>(text.replace(/(\r\n|\r|\n)$/, ""), {
    delimiter:
      extension === "csv"
        ? ","
        : extension === "tsv" || text.includes("\t")
          ? "\t"
          : ",",
    skipEmptyLines: false,
  }).data;
}
