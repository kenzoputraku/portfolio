import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: '#0f0520',
          green: '#d8b4fe',
          cyan: '#fda4af',
          muted: '#1a0a2e',
          dim: '#240d3d',
          text: '#f0e6ff',
          subtle: '#9c8cc0',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Courier New', 'monospace'],
        dream: ['Playfair Display', 'Georgia', 'serif'],
      },
      animation: {
        blink: 'blink 1s step-end infinite',
        float: 'float 6s ease-in-out infinite',
        shimmer: 'shimmer 3s ease-in-out infinite',
        'aurora-drift': 'aurora-drift 12s ease-in-out infinite',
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
        shimmer: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'aurora-drift': {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '33%': { transform: 'translate(30px, -20px) scale(1.05)' },
          '66%': { transform: 'translate(-20px, 10px) scale(0.97)' },
        },
      },
      boxShadow: {
        'green-glow': '0 0 20px rgba(216, 180, 254, 0.25)',
        'green-glow-lg': '0 0 40px rgba(216, 180, 254, 0.15)',
        'green-glow-sm': '0 0 8px rgba(216, 180, 254, 0.4)',
      },
    },
  },
  plugins: [],
};

export default config;
