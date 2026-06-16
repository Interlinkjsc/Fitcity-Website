/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,ts,tsx,vue,md,mdx}'],
  theme: {
    extend: {
      colors: {
        // Bảng màu FitCity — tối giản kiểu Phive nhưng sáng/tươi cho trẻ
        ink: { DEFAULT: '#11202e', soft: '#3a4b5c', mut: '#6b7b8c' },
        brand: { DEFAULT: '#ff5a36', dark: '#e8431f', soft: '#fff2ed' }, // coral năng lượng
        teal: { DEFAULT: '#0ea5a4', dark: '#0b7a86', soft: '#e8faf8' },   // "phát triển"
        gold: '#f4b740',
        line: '#e6edf2',
        paper: '#f5f8fa',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      borderRadius: { xl2: '18px', xl3: '26px' },
      boxShadow: { soft: '0 18px 50px -22px rgba(17,32,46,.28)' },
      maxWidth: { content: '1180px' },
      transitionTimingFunction: { phive: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [],
};
