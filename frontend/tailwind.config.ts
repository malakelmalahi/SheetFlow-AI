import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'var(--font-ibm-plex-arabic)',
          'var(--font-plus-jakarta)',
          'system-ui',
          'sans-serif',
        ],
        mono: ['var(--font-jetbrains-mono)', 'ui-monospace', 'monospace'],
      },
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        subtle: 'var(--bg-subtle)',
        ink: {
          DEFAULT: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        line: {
          DEFAULT: 'var(--border-default)',
          strong: 'var(--border-strong)',
        },
        cobalt: {
          DEFAULT: 'var(--accent-primary)',
          hover: 'var(--accent-primary-hover)',
          soft: 'var(--accent-primary-soft)',
          border: 'var(--accent-primary-border)',
        },
        emeraldSignal: {
          DEFAULT: 'var(--status-success)',
          hover: 'var(--status-success-hover)',
          soft: 'var(--status-success-soft)',
          border: 'var(--status-success-border)',
        },
        amberSignal: {
          DEFAULT: 'var(--status-warning)',
          soft: 'var(--status-warning-soft)',
          border: 'var(--status-warning-border)',
        },
        crimsonSignal: {
          DEFAULT: 'var(--status-danger)',
          soft: 'var(--status-danger-soft)',
          border: 'var(--status-danger-border)',
        },
      },
      spacing: {
        studio: 'var(--studio-gap)',
      },
      borderRadius: {
        studio: 'var(--studio-radius)',
      },
      transitionTimingFunction: {
        instrument: 'cubic-bezier(0.2, 0, 0, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
