import { copyFileSync, mkdirSync, realpathSync } from "node:fs";
import { dirname, resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const pages = [
  "404", "shop", "shop/basket", "shop/orders", "shop/account", ...["ceramic-candle", "bottle-vase", "olive-stem", "shelf-set"].map((product) => `shop/products/${product}`), "side-by-side", "workspace",
  ...["inbox", "live-view", "contacts", "insights", "saved-replies", "departments", "team", "widget-setup", "ai-assistant"].map((page) => `workspace/${page}`),
];

/** GitHub Pages has no fallback page: every fixed address gets its own copy, and 404.html opens the rest. */
const pagesCopies = (): Plugin => ({
  name: "pages-copies",
  apply: "build",
  closeBundle() {
    for (const page of pages) {
      const file = resolve("dist", `${page}.html`);
      mkdirSync(dirname(file), { recursive: true });
      copyFileSync(resolve("dist/index.html"), file);
    }
  },
});

// Windows terminals may start in "c:\\"; the real path keeps React from being bundled twice.
process.chdir(realpathSync.native(process.cwd()));

export default defineConfig({ root: process.cwd(), base: "/dorver/", plugins: [react(), pagesCopies()] });
