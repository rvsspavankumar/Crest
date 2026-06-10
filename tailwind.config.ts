import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Crest palette — calm, editorial, mountain-inspired
        ink: {
          900: "#0a0a0a",
          800: "#141414",
          700: "#1a1a1a",
          600: "#2a2a2a",
          500: "#3a3a3a",
        },
        warm: {
          50: "#f5f0e6",
          100: "#e8e3d8",
          200: "#c8b89e",
          300: "#d4a574",
          400: "#a98456",
        },
        good: "#7fb069",
        bad: "#c14545",
      },
      fontFamily: {
        serif: ["'Cormorant Garamond'", "Georgia", "serif"],
        sans: ["'Inter Tight'", "-apple-system", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
