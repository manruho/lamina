import { readFileSync, readdirSync } from "node:fs";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "./",
  worker: { format: "es" },
  plugins: [
    {
      name: "pdf-resources",
      apply: "build",
      generateBundle() {
        for (const dir of ["cmaps", "wasm", "standard_fonts"]) {
          const path = "node_modules/pdfjs-dist/" + dir;
          for (const file of readdirSync(path)) {
            this.emitFile({
              type: "asset",
              fileName: "pdf/" + dir + "/" + file,
              source: readFileSync(path + "/" + file),
            });
          }
        }
      },
    },
    VitePWA({
      manifest: {
        name: "Lamina",
        short_name: "Lamina",
        theme_color: "#ffffff",
        background_color: "#ffffff",
        display: "standalone",
        icons: [192, 512].map((n) => ({
          src: "icon" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      workbox: {
        globPatterns: [
          "pdf/**/*",
          "**/*.{js,mjs,css,html,svg,png,woff2,woff,ttf,webmanifest}",
        ],
        navigateFallback: "index.html",
      },
    }),
  ],
});
