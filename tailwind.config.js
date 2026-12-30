/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        blush: '#F8D7E8',
        rose: '#D88AB5',
        'rose-deep': '#B86694',
        lavender: '#E5DDF7',
        cream: '#FFF7E9',
        canvas: '#FFF9FC',
        ink: '#594454',
        'ink-muted': '#8A7284',
        sage: '#8CB596',
        'sage-soft': '#E3F0E6',
      },
      fontFamily: {
        display: ['Quicksand', 'ui-rounded', 'system-ui', 'sans-serif'],
        sans: ['Nunito', 'ui-rounded', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 24px -8px rgba(216, 138, 181, 0.22)',
        card: '0 4px 18px -6px rgba(89, 68, 84, 0.09)',
        nav: '0 -6px 24px -10px rgba(89, 68, 84, 0.12)',
      },
      keyframes: {
        'flower-sway': {
          '0%, 100%': { transform: 'rotate(-2deg)' },
          '50%': { transform: 'rotate(2deg)' },
        },
        'bloom-pop': {
          '0%': { transform: 'scale(0.88)', opacity: '0.7' },
          '60%': { transform: 'scale(1.06)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'fade-up': {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'flower-sway': 'flower-sway 4.2s ease-in-out infinite',
        'bloom-pop': 'bloom-pop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'fade-up': 'fade-up 0.3s ease-out',
      },
    },
  },
  plugins: [],
};
