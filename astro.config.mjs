import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import vue from '@astrojs/vue';
import sitemap from '@astrojs/sitemap';
import node from '@astrojs/node';

// rehype: prefix BASE vào link/ảnh nội bộ ('/...') trong Markdown blog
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

export default defineConfig({
  site: process.env.SITE_URL || 'https://fitcity.fit',
  base: process.env.PREVIEW_BASE || '/',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [
    tailwind(),
    vue(),
    sitemap(),
  ],
  markdown: { rehypePlugins: [rehypeBasePrefix] },
  build: { inlineStylesheets: 'auto' },
  image: { domains: [], service: { entrypoint: 'astro/assets/services/noop' } },
});
