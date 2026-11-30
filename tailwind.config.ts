import type { Config } from "tailwindcss";
// Palette follows the Strand site: warm cream paper, near-black ink, yellow + sage accents, 2px outlines with hard offset shadows.
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { cream: "#faf8f2", bark: "#111111", sun: "#ffd85a", indigo2: "#c9d3f7", pinky: "#f7c9bd", mint: "#9bc995", acorn: { DEFAULT: "#b86e0c", light: "#ffd85a", dark: "#7a4a07" }, leaf: "#3f7d3a", line: "#111111" } } },
  plugins: [],
} satisfies Config;
