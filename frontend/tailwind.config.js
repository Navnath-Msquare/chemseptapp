/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#163B67',
        secondary: '#FFFFFF',
        background: '#F5F7FB',
        accent: '#163B67',
        success: '#28a745',
        warning: '#ff9800',
        danger: '#dc3545',
        darkgray: '#333333',
      },
    },
  },
  plugins: [],
};

