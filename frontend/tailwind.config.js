const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  safelist: [{ pattern: /^tone-(success|danger|warning|info|violet|neutral|brand)$/ }],
  theme: {
    extend: {
      colors: {
        bg: c('bg'),
        surface: c('surface'),
        elevated: c('elevated'),
        line: c('line'),
        ink: c('ink'),
        muted: c('muted'),
        brand: c('brand'),
        'brand-fg': c('brand-fg'),
        'brand-soft': c('brand-soft'),
        'brand-text': c('brand-text'),
      },
      fontFamily: {
        sans: ['Inter Variable', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgb(15 23 42 / 0.04), 0 1px 3px rgb(15 23 42 / 0.05)',
        pop: '0 10px 30px -8px rgb(15 23 42 / 0.25)',
      },
    },
  },
  plugins: [],
};
