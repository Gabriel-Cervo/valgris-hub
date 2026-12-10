/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        /* ── Tokens canônicos: Dossiê de Ferro e Lacre (v2.0) ── */
        void: '#09080A',
        canvas: '#0E0D10',
        surface: {
          DEFAULT: '#151418',
          hover: '#1C1A20',
        },
        input: '#0B0A0D',
        paper: '#EFE9DC',
        ink: {
          DEFAULT: '#ECE6DA',
          secondary: '#C5BEB2',
          muted: '#968F84',
          faint: '#6E685F',
          paper: '#171412',
        },
        line: {
          subtle: 'rgba(236, 230, 218, 0.09)',
          DEFAULT: 'rgba(236, 230, 218, 0.15)',
          strong: 'rgba(236, 230, 218, 0.28)',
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
          bright: '#6096FF',
          deep: '#102454',
          wash: 'rgba(40, 100, 230, 0.13)',
          line: 'rgba(96, 150, 255, 0.45)',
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
          medo: '#ECE6DA',
          mundano: '#968F84',
        },

        /* ── Remapeamento de segurança (elimina vazamento azul-slate durante migração) ── */
        obsidian: {
          950: '#09080A',
          900: '#0E0D10',
          850: '#121115',
          800: '#151418',
          700: '#1E1C22',
          600: '#2A2730',
        },
        ivory: {
          50: '#ECE6DA',
          100: '#DDD6C8',
          200: '#C5BEB2',
          300: '#968F84',
          400: '#787167',
        },
        cobalt: {
          300: '#93B8FF',
          400: '#6096FF',
          500: '#2864E6',
          600: '#2864E6',
          700: '#1C4BC2',
          800: '#143382',
          900: '#102454',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
