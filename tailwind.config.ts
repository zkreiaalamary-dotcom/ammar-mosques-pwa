import type { Config } from 'tailwindcss';

export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sage: {
          DEFAULT: 'var(--ammar-primary, #234E3F)',
          50: '#F1F6F4',
          100: '#DCE9E3',
          200: '#B8D2C6',
          300: '#8AB5A2',
          400: '#5C937C',
          500: '#3A6B58',
          600: '#234E3F',
          700: '#1B3E32',
          800: '#152F26',
          900: '#0F221B',
        },
        gold: {
          DEFAULT: '#C2A26B',
          50: '#FAF6EE',
          100: '#F2E8D4',
          200: '#E5CFA9',
          300: '#D4B785',
          400: '#C2A26B',
          500: '#A9874E',
          600: '#886B3B',
        },
        cream: {
          DEFAULT: '#F8F4EC',
          warm: '#FFFCF5',
          sand: '#EFE8DA',
        },
        ink: {
          DEFAULT: '#26221C',
          muted: '#696256',
          soft: '#8A8375',
        },
        night: {
          DEFAULT: '#151E1A',
          card: '#1C2722',
          elevated: '#23312B',
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Amiri"', '"IBM Plex Sans Arabic"', 'serif'],
      },
      boxShadow: {
        glass: '0 8px 32px -8px rgba(35, 78, 63, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
        luxury: '0 20px 50px -15px rgba(38, 34, 28, 0.12), 0 4px 12px -2px rgba(35, 78, 63, 0.06)',
        card: '0 4px 20px -4px rgba(38, 34, 28, 0.07), 0 1px 3px rgba(38, 34, 28, 0.04)',
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
    },
  },
  plugins: [],
} satisfies Config;
