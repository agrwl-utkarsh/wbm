/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        wa: {
          green: '#00a884',
          'green-hover': '#008069',
          'green-light': '#dcf8c6',
          teal: '#075e54',
          'teal-dark': '#054a43',
        },
        bg: {
          app: '#f0f2f5',
          card: '#ffffff',
          hover: '#f0f2f5',
        },
        text: {
          primary: '#111b21',
          secondary: '#667781',
          muted: '#8696a0',
        },
        border: '#d9d9d9',
        red: '#e74c3c',
        'red-hover': '#c0392b',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}