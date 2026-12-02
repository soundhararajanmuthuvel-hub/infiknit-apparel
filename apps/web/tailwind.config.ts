import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    '../../packages/shared/src/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          'navy-deep': '#101E30',
          navy: '#191A1C',
          'navy-dark': '#191A1C',
          'navy-light': '#2B303A',
          gold: '#C59B4B',
          'gold-soft': '#E8D5B5',
          'gold-hover': '#B0883E',
          canvas: '#FBFAF8',
          surface: '#FFFFFF',
          'surface-alt': '#F3F2EE',
          'light-grey': '#F3F2EE',
          slate: '#686869',
          'slate-light': '#9D9FA2',
          border: '#E2DFD8'
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['Consolas', 'Courier New', 'monospace']
      },
      letterSpacing: {
        widest: '0.25em',
        ultra: '0.45em'
      }
    }
  },
  plugins: []
};

export default config;
