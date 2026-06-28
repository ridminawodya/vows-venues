import type { Config } from 'tailwindcss'
const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        burgundy: {
          DEFAULT: "#800020",
          deep:    "#5a0016",
          mid:    "#9c0028",
          light:  "rgba(128,0,32,0.12)",
        },
        gold: {
          DEFAULT: "#C5A059",
          light:   "#dfc07a",
          pale:    "#f0e0b8",
          muted:   "rgba(197,160,89,0.12)",
        },
        cream: {
          DEFAULT: "#fdf8f0",
          muted:   "rgba(253,248,240,0.65)",
          faint:   "rgba(253,248,240,0.45)",
        },
        dark: "#1a0008",
      },
      fontFamily: {
        cormorant: ["'Cormorant Garamond'", "serif"],
        jost:      ["'Jost'", "sans-serif"],
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        fadeUp: "fadeUp 1.1s ease both",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%":      { transform: "translateY(-12px)" },
        },
        fadeUp: {
          from: { opacity: "0", transform: "translateY(30px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
