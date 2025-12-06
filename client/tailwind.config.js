/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#EBF3FF',
          500: '#2563EB',
          700: '#1D4ED8',
        },
        neutral: {
          0: '#FFFFFF',
          50: '#F8F9FA',
          200: '#E9ECEF',
          600: '#6C757D',
          900: '#212529',
        },
        success: {
          500: '#198754',
        },
        warning: {
          500: '#FFC107',
        },
        error: {
          500: '#DC3545',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },
      borderRadius: {
        'xl': '12px',
        '2xl': '16px',
      },
      boxShadow: {
        'sm': '0 1px 2px rgba(29, 78, 216, 0.07)',
        'md': '0 4px 12px rgba(29, 78, 216, 0.1)',
        'lg': '0 10px 24px rgba(29, 78, 216, 0.12), 0 1px 4px rgba(29, 78, 216, 0.08)',
      },
    },
  },
  plugins: [],
  corePlugins: {
    preflight: false, // Disable Tailwind's preflight to avoid conflicts with Ant Design
  },
}