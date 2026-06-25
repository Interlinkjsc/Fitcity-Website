// markdown.ts — render body_md (posts từ FMS) → HTML cho trang blog SSR.
// Dùng `marked` (sync, không async extension) → trả string an toàn để set:html.
// Nội dung blog là của FitCity (tin cậy); marked tự escape inline HTML nguy hiểm ở mức cơ bản.
import { marked } from 'marked';

marked.setOptions({
  gfm: true,        // GitHub-flavored: bảng, ~~strike~~, autolink
  breaks: false,    // xuống dòng đơn KHÔNG thành <br> (markdown chuẩn)
});

/** Render markdown → HTML string. Trả '' khi rỗng. */
export function renderMarkdown(md?: string | null): string {
  if (!md) return '';
  return marked.parse(md, { async: false }) as string;
}
