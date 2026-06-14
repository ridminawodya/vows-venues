/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ["'Playfair Display'", "Georgia", "serif"],
        sans: ["'Inter'", "system-ui", "sans-serif"],
      },
      colors: {
        rose: {
          50: "#fff1f2",
          100: "#ffe4e6",
          200: "#fecdd3",
          300: "#fda4af",
          400: "#fb7185",
          500: "#f43f5e",
          600: "#e11d48",
          700: "#be123c",
          800: "#9f1239",
          900: "#881337",
        },
        blush: {
          50: "#fdf4f0",
          100: "#fbe3d9",
          200: "#f8c9b4",
          300: "#f3a488",
          400: "#ec7457",
          500: "#df5234",
          600: "#c43d22",
          700: "#a3301b",
          800: "#872b1a",
          900: "#70261a",
        },
        champagne: {
          50: "#fdfaf5",
          100: "#faf2e6",
          200: "#f5e4cc",
          300: "#edd0a5",
          400: "#e2b476",
          500: "#d99b55",
          600: "#c4813a",
          700: "#a4672f",
          800: "#86532b",
          900: "#6e4526",
        },
        ivory: {
          50: "#fefdf8",
          100: "#fdfaee",
          200: "#faf3d3",
          300: "#f5e9a8",
          400: "#ecd872",
          500: "#e0c347",
          600: "#c8a52e",
          700: "#a58126",
          800: "#876627",
          900: "#715426",
        },
      },
      backgroundImage: {
        "hero-gradient": "linear-gradient(135deg, #fdf4f0 0%, #fdfaee 40%, #fdf8f5 100%)",
        "card-gradient": "linear-gradient(145deg, #fff9f5 0%, #fdf4f0 100%)",
        "cta-gradient": "linear-gradient(135deg, #df5234 0%, #c43d22 100%)",
      },
      boxShadow: {
        soft: "0 2px 20px rgba(223, 82, 52, 0.08)",
        card: "0 4px 24px rgba(0,0,0,0.06)",
        "card-hover": "0 8px 40px rgba(223, 82, 52, 0.15)",
        glow: "0 0 30px rgba(223, 82, 52, 0.2)",
      },
      animation: {
        "fade-up": "fadeUp 0.6s ease-out forwards",
        float: "float 3s ease-in-out infinite",
        shimmer: "shimmer 2s linear infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% center" },
          "100%": { backgroundPosition: "200% center" },
        },
      },
    },
  },
  plugins: [],
};
