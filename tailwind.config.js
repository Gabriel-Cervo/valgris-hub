/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        /* ── Tokens canônicos: Sistema R3 (v4) ── */
        void: '#0f1011',
        canvas: '#121314',
        surface: {
          DEFAULT: '#17181a',
          hover: '#222326',
        },
        input: '#101113',
        paper: '#E6DFD0',
        ink: {
          DEFAULT: '#E9E4DA',
          secondary: '#D6D0C5',
          muted: '#9E988D',
          faint: '#757068',
          paper: '#1B1A1C',
        },
        line: {
          subtle: 'rgba(233, 228, 218, 0.12)',
          DEFAULT: 'rgba(233, 228, 218, 0.25)',
          strong: 'rgba(233, 228, 218, 0.35)',
        },
        crimson: {
          DEFAULT: '#B5262E',
          hover: '#C93039',
          text: '#E87479',
          ink: '#F8F3EE',
          wash: 'rgba(181, 38, 46, 0.14)',
          line: 'rgba(214, 68, 76, 0.48)',
        },
        valgris: {
          DEFAULT: '#2864E6',
          bright: '#8FB0F5',
          deep: '#102454',
          wash: 'rgba(40, 100, 230, 0.13)',
          line: 'rgba(143, 176, 245, 0.45)',
        },
        brass: {
          DEFAULT: '#C49B48',
          wash: 'rgba(196, 155, 72, 0.13)',
          line: 'rgba(196, 155, 72, 0.38)',
        },
        elem: {
          sangue: '#C92A33',
          morte: '#A6A099',
          conhecimento: '#C49B48',
          energia: '#3A96E8',
          medo: '#E9E4DA',
          mundano: '#9E988D',
        },

        /* ── Remapeamento de segurança ── */
        obsidian: {
          950: '#0f1011',
          900: '#121314',
          850: '#151618',
          800: '#17181a',
          700: '#222326',
          600: '#2b2c2f',
        },
        ivory: {
          50: '#E9E4DA',
          100: '#DDD6C8',
          200: '#D6D0C5',
          300: '#9E988D',
          400: '#757068',
        },
        cobalt: {
          300: '#8FB0F5',
          400: '#8FB0F5',
          500: '#2864E6',
          600: '#2864E6',
          700: '#1C4BC2',
          800: '#143382',
          900: '#102454',
        },
      },
      fontFamily: {
        display: ['"Cinzel"', 'Georgia', '"Times New Roman"', 'serif'],
        serif: ['"EB Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
        ui: ['"Barlow"', 'system-ui', '-apple-system', 'sans-serif'],
        condensed: ['"Barlow Condensed"', '"Barlow"', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
