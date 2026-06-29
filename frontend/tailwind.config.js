/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["Cormorant Garamond", "Georgia", "serif"],
        body:    ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        ivory:     "#F7F4EF",
        "ivory-2": "#EDE9E1",
        "ivory-3": "#E0DBCF",
        burgundy:  "#8B1A2F",
        "burgundy-dk": "#6B1224",
        "burgundy-lt": "#FAECEE",
        gold:      "#B8860B",
        "gold-lt": "#FBF4E0",
        ink:       "#1C1612",
        "ink-2":   "#4A3F36",
        "ink-3":   "#7A6E66",
        "ink-4":   "#A89F98",
      },
      borderRadius: {
        DEFAULT: "10px",
        xl: "16px",
        "2xl": "20px",
      },
    },
  },
  plugins: [],
};
