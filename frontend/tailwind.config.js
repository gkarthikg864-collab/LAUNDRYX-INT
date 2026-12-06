/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          deep: '#071525',
          dark: '#0B1F35',
          primary: '#102A43',
          secondary: '#173B5E',
        },
        cyan: {
          electric: '#35C6E8',
          sky: '#80D8EF',
        },
        status: {
          success: '#35C98B',
          warning: '#F2B84B',
          danger: '#EF6461',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(3, 12, 24, 0.45)',
        glow: '0 0 24px rgba(53, 198, 232, 0.25)',
      },
    },
  },
  plugins: [],
}
