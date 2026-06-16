/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,ts,tsx,vue,md,mdx}'],
  theme: {
    extend: {
      colors: {
        // DARK Phive-faithful (Bill duyệt 2026-06-17): nền đen + accent lime rực + chữ trắng.
        night: { DEFAULT: '#0d0d0b', soft: '#141414', card: '#1a1a17', line: '#2b2b26' },
        lime: { DEFAULT: '#c3d500', dark: '#a8b800', soft: '#e7f06a' }, // accent CHÍNH — chữ khổng lồ + CTA
        forest: { DEFAULT: '#004125', dark: '#092a1b' }, // xanh rêu đậm (hex thật Bill) — CHỮ trên nền lime + nền block forest
        brand: { DEFAULT: '#ec6d34', dark: '#d8551f', light: '#f08b24' }, // cam — icon tròn nghịch
        leaf: { DEFAULT: '#28b867', dark: '#1f9b56' },                    // xanh lá — sức khoẻ/phát triển
        sky: { DEFAULT: '#3aa0e8' },                                      // xanh dương — icon nghịch
        cloud: '#e8e8e3',     // chữ phụ trên nền đen
        mut: '#8c8c84',       // chữ mờ
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['Anton', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'], // display nén cao cho chữ khổng lồ
      },
      borderRadius: { xl2: '18px', xl3: '26px' },
      boxShadow: { glow: '0 22px 60px -28px rgba(195,213,0,.5)' },
      maxWidth: { content: '1240px' },
      transitionTimingFunction: { phive: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [],
};
