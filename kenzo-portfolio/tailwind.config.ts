import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: '#0d0d0d',
          green: '#00ff41',
          cyan: '#00e5ff',
          muted: '#1a1a1a',
          dim: '#2a2a2a',
          text: '#cccccc',
          subtle: '#666666',
        },
      },
      fontFamily: {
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
        'green-glow': '0 0 20px rgba(0, 255, 65, 0.3)',
        'green-glow-lg': '0 0 40px rgba(0, 255, 65, 0.2)',
        'green-glow-sm': '0 0 8px rgba(0, 255, 65, 0.5)',
      },
    },
  },
  plugins: [],
};

export default config;
