import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)'],
        sans: ['var(--font-body)'],
      },
      colors: {
        mira: {
          50: '#f0f4ff',
          100: '#dbe4ff',
          200: '#bccbff',
          300: '#94a9ff',
          400: '#6b82f7',
          500: '#4c6ef5',
          600: '#3b5bdb',
          700: '#364fc7',
          800: '#273287',
          900: '#1b2559',
          950: '#121634',
        },
        canvas: '#eef0f8',
      },
    },
  },
  plugins: [],
};

export default config;
