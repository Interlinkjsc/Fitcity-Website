import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import vue from '@astrojs/vue';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://fitcity.vn',
  // base='/' khi deploy thật; preview VPS dưới subpath thì set PREVIEW_BASE
  base: process.env.PREVIEW_BASE || '/',
  output: 'static',
  integrations: [
    tailwind(),
    vue(),
    // S6/T6.2 — sitemap auto. Loại trang noindex (rive-demo kỹ thuật); 404 Astro tự loại.
    // URL trong sitemap luôn theo `site` (fitcity.vn) — không dính PREVIEW_BASE.
    sitemap({
      filter: (page) => !/\/rive-demo\/?$/.test(page),
    }),
  ],
  build: { inlineStylesheets: 'auto' },
  image: { domains: [] },
});
