import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import process from "node:process";
const host = process.env.TAURI_DEV_HOST;
const pandocPath = (p: string) => resolve("node_modules/pandoc-wasm", p);

export default defineConfig(() => ({
  plugins: [react()],

  resolve: {
    alias: [
      {
        find: "pandoc-wasm/core",
        replacement: pandocPath("src/core.js"),
      },
      {
        find: /^pandoc-wasm\/wasm/,
        replacement: pandocPath("src/pandoc.wasm"),
      },
    ],
  },

  worker: {
    format: "es",
  },

  optimizeDeps: {
    exclude: ["@ffmpeg/core", "@ffmpeg/ffmpeg", "@ffmpeg/util"],
  },

  build: {
    target: "esnext",
  },

  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
}));
