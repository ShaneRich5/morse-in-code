const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
const config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Atkinson Hyperlegible Next Variable"',
          'system-ui',
          'sans-serif',
        ],
      },
      colors: {
        background: token('background'),
        foreground: token('foreground'),
        muted: token('muted'),
        primary: {
          DEFAULT: token('primary'),
          foreground: token('primary-foreground'),
        },
        wrong: token('wrong'),
        flag: {
          yellow: '#ffcb05',
          blue: '#1a3fd4',
          ink: '#0a1a5c',
        },
      },
      keyframes: {
        caret: { '0%, 55%': { opacity: 1 }, '56%, 100%': { opacity: 0 } },
      },
      animation: { caret: 'caret 1.1s step-end infinite' },
    },
  },
};

export default config;
