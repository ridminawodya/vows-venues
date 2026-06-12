import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        maroon: {
          50:  '#fdf2f4',
          100: '#fce7eb',
          200: '#f9d0d9',
          300: '#f4a8b8',
          400: '#ec7490',
          500: '#e04a6e',
          600: '#cc2d55',
          700: '#8B0000',
          800: '#7a0000',
          900: '#5c0000',
          950: '#3b0000',
        },
        gold: {
          50:  '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#FBBF24',
          500: '#D4AF37',
          600: '#B8960C',
          700: '#92700A',
          800: '#6b5007',
          900: '#4a3705',
          950: '#2d2103',
        },
        cream: {
          50:  '#FDFBF5',
          100: '#FAF6EC',
          200: '#F5EDD9',
        }
      },
      fontFamily: {
        display: ['Cormorant Garamond', 'serif'],
        body:    ['Jost', 'sans-serif'],
      },
      backgroundImage: {
        'maroon-gradient': 'linear-gradient(135deg, #5c0000 0%, #8B0000 50%, #7a0000 100%)',
        'gold-gradient':   'linear-gradient(135deg, #D4AF37 0%, #FBBF24 50%, #B8960C 100%)',
      },
      boxShadow: {
        'gold-glow': '0 0 20px rgba(212,175,55,0.25)',
        'maroon-deep': '0 8px 32px rgba(91,0,0,0.3)',
      }
    },
  },
  plugins: [],
}
export default config
