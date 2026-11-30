import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The renderer is loaded from file:// by Electron, so every asset path is relative.
export default defineConfig({
  root: "src/renderer",
  base: "./",
  plugins: [react()],
  build: {
    outDir: "../../dist/renderer",
    emptyOutDir: true,
    chunkSizeWarningLimit: 2000,
  },
});
