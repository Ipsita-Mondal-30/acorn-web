import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { cream: "#fbf6ec", bark: "#2d2118", acorn: { DEFAULT: "#e08a1e", light: "#f6b44c", dark: "#8a5200" }, leaf: "#2f7d5b", line: "#eadfce" } } },
  plugins: [],
} satisfies Config;
