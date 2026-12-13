import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "./",
  worker: { format: "es" },
  plugins: [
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
        globPatterns: ["**/*.{js,css,html,svg,png,woff2,woff,ttf,webmanifest}"],
        navigateFallback: "index.html",
      },
    }),
  ],
});
