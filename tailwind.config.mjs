/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,ts,tsx,vue,md,mdx}'],
  theme: {
    extend: {
      colors: {
        // Bảng màu THẬT FitCity (bóc từ fitcity.vn 2026-06-16) — tối giản kiểu Phive, tươi cho trẻ
        ink: { DEFAULT: '#11202e', soft: '#3a4b5c', mut: '#808080' },
        brand: { DEFAULT: '#ec6d34', dark: '#d8551f', light: '#f08b24', soft: '#fff1e9' }, // cam chủ đạo
        gold: { DEFAULT: '#fcba00', soft: '#fff6db' },                                     // vàng-gold
        leaf: { DEFAULT: '#28b867', dark: '#1f9b56', soft: '#e7f8ef' },                    // xanh lá: sức khoẻ/phát triển
        line: '#e6edf2',
        paper: '#f3f4f5',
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
