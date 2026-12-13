declare module "@citation-js/core" {
  export const plugins: {
    input: {
      chain(
        input: string,
        options: { forceType: "@bibtex/text" },
      ): {
        title?: string;
        author?: {
          family?: string;
          given?: string;
          literal?: string;
          "non-dropping-particle"?: string;
        }[];
        issued?: { "date-parts"?: number[][] };
        "container-title"?: string;
        DOI?: string;
      }[];
    };
  };
}
declare module "@citation-js/plugin-bibtex";
