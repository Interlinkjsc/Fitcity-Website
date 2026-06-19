import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import vue from '@astrojs/vue';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';

// rehype: prefix BASE vào link/ảnh nội bộ ('/...') trong Markdown blog (S7) — để chạy đúng
// cả khi preview host dưới subpath. Production base='/' nên no-op. (href() helper chỉ áp cho .astro.)
function rehypeBasePrefix() {
  const base = (process.env.PREVIEW_BASE || '/').replace(/\/+$/, '');
  return (tree) => {
    if (!base) return;
    const walk = (node) => {
      if (node.type === 'element' && node.properties) {
        for (const attr of ['href', 'src']) {
          const v = node.properties[attr];
          if (typeof v === 'string' && v.startsWith('/') && !v.startsWith('//')) {
            node.properties[attr] = base + v;
          }
        }
      }
      if (node.children) node.children.forEach(walk);
    };
    walk(tree);
  };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://fitcity.vn',
  // base='/' khi deploy thật; preview VPS dưới subpath thì set PREVIEW_BASE
  base: process.env.PREVIEW_BASE || '/',
  output: 'server',
  adapter: cloudflare({
    platformProxy: { enabled: true },
  }),
  integrations: [
    tailwind(),
    vue(),
    // S6/T6.2 — sitemap auto. Loại trang noindex (rive-demo kỹ thuật); 404 Astro tự loại.
    // URL trong sitemap luôn theo `site` (fitcity.vn) — không dính PREVIEW_BASE.
    sitemap({
      filter: (page) => !/\/(rive-demo|gallery-demo)\/?$/.test(page),
    }),
  ],
  markdown: { rehypePlugins: [rehypeBasePrefix] },
  build: { inlineStylesheets: 'auto' },
  image: { domains: [], service: { entrypoint: 'astro/assets/services/noop' } },
  vite: {
    ssr: {
      // node:fs chỉ dùng tại build-time (prerender pages) — không bundle vào CF Worker
      external: ['node:fs', 'node:path', 'node:url', 'node:os'],
    },
  },
});
