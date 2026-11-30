import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";

// The hub's celestial theme: always dark, deep-space glass over the starfield, starlight
// gold and cosmic violet / cyan for accents. (main.tsx sets the .dark class for good.)
const config = defineConfig({
  globalCss: {
    "html, body, #root": { height: "100%", margin: 0, overflow: "hidden" },
    body: { bg: "#04050f", color: "fg", userSelect: "none" },
    "::selection": { bg: "rgba(245,198,107,0.3)" },
    "::-webkit-scrollbar": { width: "10px" },
    "::-webkit-scrollbar-thumb": { bg: "rgba(160,180,255,0.18)", borderRadius: "10px", border: "3px solid transparent", backgroundClip: "content-box" },
  },
  theme: {
    tokens: {
      fonts: {
        heading: { value: "'Noto Sans', 'Segoe UI', system-ui, sans-serif" },
        body: { value: "'Noto Sans', 'Segoe UI', system-ui, sans-serif" },
      },
    },
    semanticTokens: {
      colors: {
        glass: { value: "rgba(12, 16, 40, 0.58)" },
        glassStrong: { value: "rgba(10, 13, 34, 0.82)" },
        glassBorder: { value: "rgba(160, 180, 255, 0.12)" },
        accent: { value: "#f5c66b" },          // starlight
        nebula: { value: "#8b5cf6" },
        comet: { value: "#38bdf8" },
        fg: { value: "#e8ecff" },
        "fg.muted": { value: "#9aa3c7" },
        "fg.subtle": { value: "#5d6690" },
      },
    },
  },
});

export const system = createSystem(defaultConfig, config);

/** Gradient pairs: [from, to]. */
export const cosmic = {
  star: ["#f5c66b", "#f59e0b"] as [string, string],
  nebula: ["#8b5cf6", "#ec4899"] as [string, string],
  comet: ["#38bdf8", "#6366f1"] as [string, string],
};
