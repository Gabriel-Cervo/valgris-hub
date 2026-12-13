/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        /* ── Tokens canônicos: Zine do Fim (v5) ── */
        'z-black': '#14110f',
        'z-paper': 'var(--z-paper)',
        'z-ink2': 'var(--z-ink-2)',
        'z-ink3': 'var(--z-ink-3)',
        'z-rule': 'var(--z-rule)',
        'z-empty': 'var(--z-empty)',
        'z-app': '#e8b83c',
        'z-app2': '#d65a6e',
        'z-mind': '#5a9ec4',
        'z-main': 'var(--main)',

        /* ── Superfícies & Tinta mapeadas para o Zine ── */
        void: '#14110f',
        canvas: '#14110f',
        surface: {
          DEFAULT: '#1d1915',
          hover: '#26211b',
        },
        input: '#14110f',
        paper: '#E6DFD0',
        ink: {
          DEFAULT: 'var(--z-paper)',
          secondary: 'var(--z-ink-2)',
          muted: 'var(--z-ink-3)',
          faint: 'var(--z-muted-skill)',
          paper: '#1B1A1C',
        },
        line: {
          subtle: 'var(--z-rule)',
          DEFAULT: 'var(--line-default)',
          strong: 'var(--z-empty)',
        },
        crimson: {
          DEFAULT: '#d65a6e',
          hover: '#e27283',
          text: '#d65a6e',
          ink: '#14110f',
          wash: 'rgba(214, 90, 110, 0.14)',
          line: '#d65a6e',
        },
        valgris: {
          DEFAULT: '#e8b83c',
          bright: '#e8b83c',
          deep: '#1d1915',
          wash: 'rgba(232, 184, 60, 0.12)',
          line: '#e8b83c',
        },
        brass: {
          DEFAULT: '#e8b83c',
          wash: 'rgba(232, 184, 60, 0.12)',
          line: '#e8b83c',
        },
        elem: {
          sangue: '#d65a6e',
          morte: '#bfb3a0',
          conhecimento: '#e8b83c',
          energia: '#5a9ec4',
          medo: '#eee4d2',
          mundano: '#9b8f7b',
        },

        /* ── Remapeamento de segurança ── */
        obsidian: {
          950: '#14110f',
          900: '#14110f',
          850: '#1d1915',
          800: '#1d1915',
          700: '#26211b',
          600: '#342d26',
        },
        ivory: {
          50: '#eee4d2',
          100: '#e2e2e2',
          200: '#bfb3a0',
          300: '#9b8f7b',
          400: '#8a7f6c',
        },
        cobalt: {
          300: '#5a9ec4',
          400: '#5a9ec4',
          500: '#5a9ec4',
          600: '#2864E6',
          700: '#1C4BC2',
          800: '#143382',
          900: '#102454',
        },
      },
      fontFamily: {
        gothic: ['"UnifrakturCook"', 'Georgia', 'serif'],
        anton: ['"Anton"', 'Impact', 'sans-serif'],
        typewriter: ['"Special Elite"', 'ui-monospace', 'monospace'],
        serif: ['"EB Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
        display: ['"Anton"', 'Impact', 'sans-serif'],
        ui: ['"Special Elite"', 'ui-monospace', 'monospace'],
        condensed: ['"Anton"', 'Impact', 'sans-serif'],
        sans: ['"Special Elite"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
