import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import vue from '@astrojs/vue';

// https://astro.build/config
// (sitemap sẽ thêm ở Sprint S6 — SEO & Performance)
export default defineConfig({
  site: 'https://fitcity.vn',
  // base='/' khi deploy thật; preview VPS dưới subpath thì set PREVIEW_BASE
  base: process.env.PREVIEW_BASE || '/',
  output: 'static',
  integrations: [tailwind(), vue()],
  build: { inlineStylesheets: 'auto' },
  image: { domains: [] },
});
