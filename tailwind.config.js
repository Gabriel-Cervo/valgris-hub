/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        /* ── Tokens canônicos: Zine do Fim (v5) ── */
        'z-black': '#0b0b0b',
        'z-paper': '#f2f2f2',
        'z-ink2': '#bdbdbd',
        'z-ink3': '#9a9a9a',
        'z-rule': '#2b2b2b',
        'z-empty': '#555555',
        'z-app': '#ffe600',
        'z-app2': '#ff2fa0',
        'z-main': 'var(--main)',

        /* ── Superfícies & Tinta mapeadas para o Zine ── */
        void: '#0b0b0b',
        canvas: '#0b0b0b',
        surface: {
          DEFAULT: '#111111',
          hover: '#1a1a1a',
        },
        input: '#0b0b0b',
        paper: '#E6DFD0',
        ink: {
          DEFAULT: '#f2f2f2',
          secondary: '#bdbdbd',
          muted: '#9a9a9a',
          faint: '#8a8a8a',
          paper: '#1B1A1C',
        },
        line: {
          subtle: '#2b2b2b',
          DEFAULT: '#3a3a3a',
          strong: '#555555',
        },
        crimson: {
          DEFAULT: '#ff2fa0',
          hover: '#ff52b0',
          text: '#ff2fa0',
          ink: '#0b0b0b',
          wash: 'rgba(255, 47, 160, 0.14)',
          line: '#ff2fa0',
        },
        valgris: {
          DEFAULT: '#ffe600',
          bright: '#ffe600',
          deep: '#111111',
          wash: 'rgba(255, 230, 0, 0.12)',
          line: '#ffe600',
        },
        brass: {
          DEFAULT: '#ffe600',
          wash: 'rgba(255, 230, 0, 0.12)',
          line: '#ffe600',
        },
        elem: {
          sangue: '#ff2fa0',
          morte: '#bdbdbd',
          conhecimento: '#ffe600',
          energia: '#3ba3ff',
          medo: '#f2f2f2',
          mundano: '#9a9a9a',
        },

        /* ── Remapeamento de segurança ── */
        obsidian: {
          950: '#0b0b0b',
          900: '#0b0b0b',
          850: '#111111',
          800: '#111111',
          700: '#1a1a1a',
          600: '#2b2b2b',
        },
        ivory: {
          50: '#f2f2f2',
          100: '#e2e2e2',
          200: '#bdbdbd',
          300: '#9a9a9a',
          400: '#8a8a8a',
        },
        cobalt: {
          300: '#3ba3ff',
          400: '#3ba3ff',
          500: '#3ba3ff',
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
