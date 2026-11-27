/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Deep navy: headings, primary navigation, primary buttons
        navy: {
          950: '#0a1b33',
          900: '#0f2747',
          800: '#163461',
          700: '#1d4580',
        },
        // Subtle blue accents
        accent: {
          50: '#eff5ff',
          100: '#dce9fd',
          200: '#bcd4f8',
          500: '#3b7dd8',
          600: '#2a64b8',
        },
        // Neutrals
        surface: '#f5f7fa', // very light gray page background
        line: '#dde3ea', // light gray borders
        ink: '#2f3b4c', // body text
        muted: '#58687d', // secondary text (4.5:1+ on white and surface)
        // Status colors
        success: { DEFAULT: '#15803d', soft: '#e8f5ec' },
        warning: { DEFAULT: '#b45309', soft: '#fdf3e3' },
        danger: { DEFAULT: '#b91c1c', soft: '#fcebeb' },
      },
      fontFamily: {
        serif: ['"Source Serif 4"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        sans: ['"Source Sans 3"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 1px 2px rgba(15, 39, 71, 0.06)',
      },
    },
  },
  plugins: [],
};
