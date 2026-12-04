/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    container: { center: true },
    extend: {
      colors: {
        // Bottle-green black of court robes and old law-book cloth.
        ink: { 950: '#070C0A', 900: '#0C1411', 800: '#131E1A', 700: '#1C2B25', 600: '#2A3E36', 500: '#4B5C54' },
        ivory: { 50: '#FAF7F0', 100: '#F3EEE2', 200: '#E7DFCD', 300: '#D6CAB1' },
        // Brass: scales, seals, nameplates.
        gold: { 100: '#F7EBCB', 200: '#EEDCAF', 300: '#E2C88B', 400: '#CFAA63', 500: '#B48A45', 600: '#93702F', 700: '#765722' },
        // Sealing wax and the oxblood leather of the case diary.
        wax: { 300: '#D98A82', 400: '#B5423F', 500: '#8E2A2B', 600: '#701D20', 700: '#531417', 800: '#3A0D10', 900: '#26080B' },
        // Green ledger paper.
        ledger: { 50: '#F1F3E9', 100: '#E6EBDE', 200: '#DCE5D6', 300: '#C7D5C0', 400: '#A8BBA2' },
        stone: { 600: '#4C5650', 500: '#66706A' },
      },
      fontFamily: {
        display: ['"Bodoni Moda"', '"Tiro Hindi"', 'Didot', 'Georgia', '"Times New Roman"', 'serif'],
        text: ['Newsreader', '"Tiro Hindi"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['Jost', 'Mukta', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'Arial', 'sans-serif'],
        script: ['"Pinyon Script"', '"Tiro Hindi"', 'cursive'],
        name: ['"Bodoni Moda"', 'Gotu', '"Tiro Hindi"', 'Didot', 'Georgia', 'serif'],
      },
      letterSpacing: { eyebrow: '0.26em' },
      maxWidth: { site: '82rem', prose: '42rem' },
      transitionTimingFunction: {
        court: 'cubic-bezier(0.16, 1, 0.3, 1)',
        swing: 'cubic-bezier(0.76, 0, 0.24, 1)',
      },
      boxShadow: {
        card: '0 1px 2px rgba(12,20,17,0.05), 0 10px 28px -14px rgba(12,20,17,0.22)',
        lift: '0 2px 4px rgba(12,20,17,0.06), 0 30px 60px -24px rgba(12,20,17,0.42)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(18px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        'fade-up': 'fade-up 0.9s cubic-bezier(0.16,1,0.3,1) both',
        'fade-in': 'fade-in 0.6s ease both',
        'spin-slow': 'spin-slow 120s linear infinite',
      },
    },
  },
  plugins: [],
};
