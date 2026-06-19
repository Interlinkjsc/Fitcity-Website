// Content collection BLOG (S7) — cẩm nang SEO TOFU cho phụ huynh.
// Markdown thuần (Astro 4 hỗ trợ sẵn, không cần @astrojs/mdx). FAQ + related lấy từ frontmatter.
import { defineCollection, z } from 'astro:content';

const blog = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    // Phân loại hiển thị + lọc.
    category: z.enum(['Chỉnh tư thế', 'Vận động & chiều cao', 'Cẩm nang phụ huynh']),
    tags: z.array(z.string()).default([]),
    // pillar = trang trụ (pillar page) gom cluster; others = bài vệ tinh.
    pillar: z.boolean().default(false),
    // icon (IconName) thay hero khi chưa có ảnh thật (giữ tông icon tròn).
    heroIcon: z.string().default('target'),
    heroColor: z.enum(['lime', 'brand', 'leaf', 'sky']).default('lime'),
    readMins: z.number().default(5),
    // FAQ in-page → FAQPage schema (rich result).
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    // Internal link đích (T7.3): slug chương trình & chi nhánh liên quan.
    relatedPrograms: z.array(z.string()).default([]),
    relatedBranches: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
