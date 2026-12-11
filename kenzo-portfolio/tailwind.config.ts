import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: '#1d1d1f',
          green: '#0071e3',
          cyan: '#34aadc',
          muted: '#2d2d2f',
          dim: '#3a3a3c',
          text: '#e8e8ed',
          subtle: '#86868b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Courier New', 'monospace'],
      },
      animation: {
        blink: 'blink 1s step-end infinite',
        float: 'float 6s ease-in-out infinite',
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      boxShadow: {
        'green-glow': '0 4px 24px rgba(0,0,0,0.4)',
        'green-glow-lg': '0 8px 40px rgba(0,0,0,0.5)',
        'green-glow-sm': '0 2px 12px rgba(0,0,0,0.3)',
      },
    },
  },
  plugins: [],
};

export default config;
