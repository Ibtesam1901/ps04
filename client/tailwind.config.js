/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: '#FFF8DF',
          canvas: '#FAF5E4',
          surface: '#FFFDF7',
          muted: '#F3EEDB',
        },
        forest: {
          DEFAULT: '#1E3A2E',
          hover: '#162C22',
          light: '#2B5040',
          soft: '#EAF0EC',
        },
        sage: {
          DEFAULT: '#C7CBB8',
          light: '#DDE0D2',
          dark: '#7A8372',
        },
        stone: {
          DEFAULT: '#E8E4D8',
          light: '#F2EFE6',
          border: '#E2DDD0',
        },
        charcoal: {
          DEFAULT: '#252823',
          muted: '#5A5E55',
          subtle: '#868A80',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        editorial: '0 10px 30px -10px rgba(30, 58, 46, 0.08), 0 2px 8px -2px rgba(37, 40, 35, 0.04)',
        card: '0 4px 16px -4px rgba(37, 40, 35, 0.05), 0 1px 3px rgba(37, 40, 35, 0.03)',
        floating: '0 28px 60px -15px rgba(30, 58, 46, 0.28), 0 12px 24px -8px rgba(37, 40, 35, 0.12)',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) rotate(-1.5deg)' },
          '50%': { transform: 'translateY(-10px) rotate(0.5deg)' },
        },
        floatReverse: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(8px)' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'float-slow': 'floatSlow 7s ease-in-out infinite',
        'float-reverse': 'floatReverse 8s ease-in-out infinite',
        'fade-in-up': 'fadeInUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
    },
  },
  plugins: [],
};
