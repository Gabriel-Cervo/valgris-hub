/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        /* ── Tokens canônicos: Zine do Fim (v5) ── */
        'z-black': 'rgb(var(--base-rgb) / <alpha-value>)',
        'z-ok': 'var(--status-ok)',
        'z-paper': 'var(--z-paper)',
        'z-ink2': 'var(--z-ink-2)',
        'z-ink3': 'var(--z-ink-3)',
        'z-rule': 'var(--z-rule)',
        'z-empty': 'var(--z-empty)',
        'z-app': 'var(--z-app)',
        'z-app2': 'rgb(var(--rose-rgb) / <alpha-value>)',
        'z-mind': 'var(--z-mind)',
        'z-main': 'var(--main)',

        /* ── Superfícies & Tinta mapeadas para o Zine ── */
        void: 'rgb(var(--base-rgb) / <alpha-value>)',
        canvas: 'var(--z-black)',
        surface: {
          DEFAULT: 'rgb(var(--surface-rgb) / <alpha-value>)',
          hover: 'var(--bg-surface-hover)',
        },
        input: 'var(--z-black)',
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
          DEFAULT: 'var(--z-app-2)',
          hover: '#e27283',
          text: 'var(--z-app-2)',
          ink: 'var(--z-black)',
          wash: 'rgba(214, 90, 110, 0.14)',
          line: 'var(--z-app-2)',
        },
        valgris: {
          DEFAULT: 'var(--z-app)',
          bright: 'var(--z-app)',
          deep: 'var(--bg-surface)',
          wash: 'rgba(232, 184, 60, 0.12)',
          line: 'var(--z-app)',
        },
        brass: {
          DEFAULT: 'var(--z-app)',
          wash: 'rgba(232, 184, 60, 0.12)',
          line: 'var(--z-app)',
        },
        elem: {
          sangue: 'var(--z-app-2)',
          morte: 'var(--z-ink-2)',
          conhecimento: 'var(--z-app)',
          energia: 'var(--z-mind)',
          medo: 'var(--z-paper)',
          mundano: 'var(--z-ink-3)',
        },

        /* ── Remapeamento de segurança ── */
        obsidian: {
          950: 'var(--z-black)',
          900: 'var(--z-black)',
          850: 'var(--bg-surface)',
          800: 'var(--bg-surface)',
          700: 'var(--bg-surface-hover)',
          600: 'var(--z-rule)',
        },
        ivory: {
          50: 'var(--z-paper)',
          100: '#e2e2e2',
          200: 'var(--z-ink-2)',
          300: 'var(--z-ink-3)',
          400: 'var(--z-muted-skill)',
        },
        cobalt: {
          300: 'var(--z-mind)',
          400: 'var(--z-mind)',
          500: 'var(--z-mind)',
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
