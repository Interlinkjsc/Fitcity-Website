/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,ts,tsx,vue,md,mdx}'],
  theme: {
    extend: {
      colors: {
        // BRAND CHÍNH (anh Quân duyệt 2026-06-19): chỉ 2 màu — xanh #016F44 + cam #EC6B25.
        night: { DEFAULT: '#0d0d0b', soft: '#141414', card: '#1a1a17', line: '#2b2b26' },
        // 'lime' = token accent CHÍNH (giữ tên cũ để khỏi đụng ~15 file) nhưng value = CAM brand #EC6B25.
        lime: { DEFAULT: '#EC6B25', dark: '#d8551f', soft: '#f3a06a' }, // accent CHÍNH — chữ khổng lồ + CTA (CAM brand)
        forest: { DEFAULT: '#016F44', dark: '#014d2f' }, // xanh brand (hex anh Quân) — CHỮ trên nền cam + nền block xanh
        brand: { DEFAULT: '#EC6B25', dark: '#d8551f', light: '#f08b24' }, // cam brand — icon tròn
        leaf: { DEFAULT: '#28b867', dark: '#1f9b56' },                    // xanh lá phụ — icon sức khoẻ
        sky: { DEFAULT: '#3aa0e8' },                                      // xanh dương phụ — icon
        cloud: '#e8e8e3',     // chữ phụ trên nền đen
        mut: '#8c8c84',       // chữ mờ
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['Anton', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'], // display nén cao cho chữ khổng lồ
      },
      borderRadius: { xl2: '18px', xl3: '26px' },
      boxShadow: { glow: '0 22px 60px -28px rgba(236,107,37,.5)' },
      maxWidth: { content: '1240px' },
      transitionTimingFunction: { phive: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [],
};
