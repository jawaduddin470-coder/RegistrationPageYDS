import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: 'rgb(var(--rgb-ivory) / <alpha-value>)',
          soft: 'rgb(var(--rgb-ivory-soft) / <alpha-value>)',
          warm: 'rgb(var(--rgb-ivory-warm) / <alpha-value>)',
          deep: 'rgb(var(--rgb-ivory-deep) / <alpha-value>)',
        },
        chamber: {
          navy: 'rgb(var(--rgb-chamber-navy) / <alpha-value>)',
          midnight: 'rgb(var(--rgb-chamber-midnight) / <alpha-value>)',
          slate: 'rgb(var(--rgb-chamber-slate) / <alpha-value>)',
          ink: 'rgb(var(--rgb-ink-primary) / <alpha-value>)',
          muted: 'rgb(var(--rgb-ink-muted) / <alpha-value>)',
        },
        loksabha: {
          DEFAULT: 'rgb(var(--rgb-loksabha) / <alpha-value>)',
          dark: 'rgb(var(--rgb-loksabha-dark) / <alpha-value>)',
          tint: 'rgb(var(--rgb-loksabha-tint) / <alpha-value>)',
        },
        rajyasabha: {
          DEFAULT: 'rgb(var(--rgb-rajyasabha) / <alpha-value>)',
          dark: 'rgb(var(--rgb-rajyasabha-dark) / <alpha-value>)',
          tint: 'rgb(var(--rgb-rajyasabha-tint) / <alpha-value>)',
        },
        sengol: {
          DEFAULT: 'rgb(var(--rgb-sengol-gold) / <alpha-value>)',
          light: 'rgb(var(--rgb-sengol-light) / <alpha-value>)',
          dark: 'rgb(var(--rgb-sengol-dark) / <alpha-value>)',
          tint: 'rgb(var(--rgb-sengol-tint) / <alpha-value>)',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      fontSize: {
        'display-hero': [
          'clamp(2.25rem, 1.4rem + 3.2vw, 4.65rem)',
          { lineHeight: '1.05', letterSpacing: '-0.02em' },
        ],
        'display-section': [
          'clamp(1.7rem, 1.2rem + 2.0vw, 3.05rem)',
          { lineHeight: '1.1', letterSpacing: '-0.015em' },
        ],
        'display-statement': [
          'clamp(1.4rem, 1.1rem + 1.35vw, 2.35rem)',
          { lineHeight: '1.22', letterSpacing: '-0.01em' },
        ],
        'display-card': [
          'clamp(1.25rem, 1.08rem + 0.85vw, 1.7rem)',
          { lineHeight: '1.2', letterSpacing: '-0.01em' },
        ],
      },
      borderRadius: {
        editorial: 'var(--radius-md)',
        panel: 'var(--radius-lg)',
        monument: 'var(--radius-xl)',
      },
      boxShadow: {
        editorial: 'var(--shadow-editorial)',
        chamber: 'var(--shadow-chamber)',
        gold: 'var(--shadow-gold-halo)',
        glass: 'var(--shadow-glass)',
      },
      spacing: {
        section: 'clamp(4rem, 3rem + 4vw, 6.75rem)',
        'section-sm': 'clamp(2.75rem, 2rem + 2.5vw, 4.25rem)',
      },
      maxWidth: {
        editorial: '80rem',
        prose: '65ch',
      },
    },
  },
  plugins: [],
};

export default config;
