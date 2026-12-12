// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./context/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          DEFAULT: 'var(--gold)',
          light: 'var(--gold-light)',
          dark: 'var(--gold-dark)',
        },
        surface: {
          DEFAULT: 'var(--bg)',
          raised: 'var(--card-bg)',
          inset: 'var(--surface-inset)',
        },
      },
      fontFamily: {
        sans: ['var(--font-family)', 'sans-serif'],
        serif: ['var(--font-serif)', 'Playfair Display', 'Georgia', 'serif'],
      },
      letterSpacing: {
        luxe: '0.18em',
        'luxe-tight': '0.08em',
      },
      boxShadow: {
        luxe: 'var(--shadow-luxe)',
        'luxe-sm': 'var(--shadow-luxe-sm)',
        'gold-glow': '0 8px 24px -6px var(--gold-glow)',
      },
      borderRadius: {
        luxe: 'var(--button-radius)',
      },
      transitionTimingFunction: {
        luxe: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      transitionDuration: {
        luxe: '450ms',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        shimmer: 'shimmer 2.5s linear infinite',
      },
    },
  },
  plugins: [],
}
