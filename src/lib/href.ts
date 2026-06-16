// Prefix link nội bộ bằng BASE_URL (để chạy đúng cả khi host dưới subpath preview).
const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');
export function href(path: string): string {
  if (!path.startsWith('/')) return path; // external / mailto / tel / anchor thuần
  return BASE + path || '/';
}
