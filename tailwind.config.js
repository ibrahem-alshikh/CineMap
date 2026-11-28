/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#161A24', forest: '#1C2230', sand: '#F6D9A0', cream: '#F3EFE6',
        gold: 'rgb(var(--gold) / <alpha-value>)',      // amber, darker on light / brighter on dark for contrast
        fern: '#0E6B6B', moss: '#2B7A74', sage: '#9AA7B8', clay: '#D2604A',
        bg: { DEFAULT: '#F7F4EE', dark: '#12151C' },
        surface: { DEFAULT: '#FFFFFF', dark: '#1B2130' },
        primary: { DEFAULT: '#0E6B6B', dark: '#F6D9A0' },
        accent: '#C9801A',
        slate: {
          50: '#F7F4EE', 100: '#EFEBE2', 200: '#E2DCCE', 300: '#CFC8B8', 400: '#9AA0AE',
          500: '#656D80', 600: '#4F566A', 700: '#343B4D', 800: '#252B3B', 900: '#1B2030',
        },
      },
      fontFamily: {
        sans: ['"DM Sans"', 'Tajawal', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)'],
      },
      keyframes: {
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
      animation: {
        marquee: 'marquee 40s linear infinite',
        floaty: 'floaty 6s ease-in-out infinite',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
};
