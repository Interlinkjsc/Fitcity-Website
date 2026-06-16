import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import vue from '@astrojs/vue';

// https://astro.build/config
// (sitemap sẽ thêm ở Sprint S6 — SEO & Performance)
export default defineConfig({
  site: 'https://fitcity.vn',
  output: 'static',
  integrations: [tailwind(), vue()],
  build: { inlineStylesheets: 'auto' },
  image: { domains: [] },
});
