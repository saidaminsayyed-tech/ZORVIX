/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          darkBg: '#0B1020',
          darkSurface: '#141B2D',
          darkPrimary: '#8B5CF6',
          darkSecondary: '#3B82F6',
          darkText: '#F8FAFC',
          lightBg: '#F8FAFC',
          lightSurface: '#FFFFFF',
          lightPrimary: '#7C3AED',
          lightSecondary: '#2563EB',
          lightText: '#0F172A',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
