/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        forest: {
          50: '#EEF5F0',
          100: '#E6EEE7',
          200: '#C5DBC9',
          300: '#9AC0A2',
          400: '#659C74',
          500: '#3C7B52',
          600: '#275E3C',
          700: '#1B4B33',
          800: '#123B2A',
          900: '#0C281C',
          950: '#071A12',
        },
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#16A36A',
          700: '#128556',
          800: '#0E6A45',
          900: '#0B5337',
          950: '#052E1E',
        },
        limeaccent: {
          100: '#F1FBD9',
          200: '#E0F6B3',
          300: '#CBEE8E',
          400: '#B8E986',
          500: '#9CD85F',
        },
        sage: {
          50: '#F7F9F5',
          100: '#E6EEE7',
          200: '#D3E0D5',
          300: '#B5C9B8',
          400: '#8CA891',
          500: '#65826B',
          600: '#4B6551',
          700: '#394D3E',
          800: '#27352B',
          900: '#17231D',
        },
      },
      fontFamily: {
        sans: ['var(--font-manrope)', 'var(--font-noto-tamil)', 'system-ui', '-apple-system', 'sans-serif'],
        tamil: ['var(--font-noto-tamil)', 'var(--font-manrope)', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 2px rgba(18, 59, 42, 0.04), 0 6px 18px -4px rgba(18, 59, 42, 0.06)',
        'card-hover': '0 4px 12px rgba(18, 59, 42, 0.07), 0 14px 28px -6px rgba(18, 59, 42, 0.1)',
        'elevated': '0 12px 32px -6px rgba(18, 59, 42, 0.14), 0 4px 12px -2px rgba(18, 59, 42, 0.06)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scan-line': {
          '0%': { top: '5%' },
          '50%': { top: '90%' },
          '100%': { top: '5%' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'scan-line': 'scan-line 2.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
