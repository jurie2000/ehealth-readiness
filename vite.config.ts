import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { katalogPlugin } from "./src/katalog/vite-plugin.ts";

// Kundendaten bleiben im Browser: Verbindungen zu fremden Hosts sind verboten.
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

// Nur im Build: `vite dev` setzt Styles inline.
const haertung = (): Plugin => ({
  name: "haertung",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      attrs: { "http-equiv": "Content-Security-Policy", content: csp },
      injectTo: "head-prepend",
    },
    {
      tag: "meta",
      attrs: { name: "referrer", content: "no-referrer" },
      injectTo: "head-prepend",
    },
  ],
});

export default defineConfig({
  // Relativ, damit die App unter jedem Pfad läuft
  base: "./",
  plugins: [
    react(),
    katalogPlugin(),
    haertung(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script",
      manifest: {
        name: "Readiness-Check",
        short_name: "Readiness",
        lang: "de",
        display: "standalone",
        background_color: "#f5ead8",
        theme_color: "#f5ead8",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      workbox: { globPatterns: ["**/*.{js,css,html,svg,woff2}"] },
    }),
  ],
  build: {
    // Schriften nie als data:-URL einbetten, sonst blockiert `font-src 'self'` sie
    assetsInlineLimit: (datei) => (/\.woff2?$/.test(datei) ? false : undefined),
  },
});
