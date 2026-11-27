import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { cream: "#1f1f1f", bark: "#f4f1ea", sun: "#ffd84d", indigo2: "#6c6cf2", pinky: "#e79af7", mint: "#3ed598", acorn: { DEFAULT: "#e08a1e", light: "#f6b44c", dark: "#8a5200" }, leaf: "#2f7d5b", line: "#3b3b3b" } } },
  plugins: [],
} satisfies Config;
