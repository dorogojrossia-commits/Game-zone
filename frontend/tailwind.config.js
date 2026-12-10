/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        gz: {
          bg: '#07070b',
          surface: '#101018',
          card: '#141420',
          border: '#222235',
          purple: '#8b5cf6',
          blue: '#3b82f6',
          neon: '#06b6d4',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 25px -5px rgba(139, 92, 246, 0.35)',
        neon: '0 0 20px -4px rgba(6, 182, 212, 0.4)',
      },
    },
  },
  plugins: [],
};
