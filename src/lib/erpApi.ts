// erpApi.ts — Public read-only API client. Gọi FMS để lấy data hiển thị website.
// Không có POST/PUT/DELETE — mọi ghi đều qua ERP admin (fitcity-developer).

const BASE = ((typeof process !== 'undefined' ? process.env.ERP_API_URL : undefined)
  ?? import.meta.env.ERP_API_URL
  ?? 'http://localhost:3000'
).replace(/\/+$/, '');

async function get<T>(path: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${BASE}/api/web${path}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return fallback;
    return res.json() as Promise<T>;
  } catch {
    return fallback;
  }
}

export interface Branch {
  id: string;
  slug: string;
  name: string;
  address?: string;
  city?: string;
  district?: string;
  phone?: string;
  hours?: string;
  metric?: string;
  coach?: string;
  image_key?: string;
  sort?: number;
  is_main?: boolean;
  published?: boolean;
}

export interface Program {
  id: string;
  slug: string;
  name: string;
  age?: string;
  ages?: string;
  tagline?: string;
  summary?: string;
  body?: string;
  accent?: string;
  image_key?: string;
  sort?: number;
  published?: boolean;
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  body_md?: string;
  hero_key?: string;
  status?: string;
  tags?: string[];
  published_at?: string;
}

export async function getBranches(): Promise<Branch[]> {
  return get<Branch[]>('/branches', []);
}

export async function getBranch(slug: string): Promise<Branch | null> {
  return get<Branch | null>(`/branches/${encodeURIComponent(slug)}`, null);
}

export async function getPrograms(): Promise<Program[]> {
  return get<Program[]>('/programs', []);
}

export async function getProgram(slug: string): Promise<Program | null> {
  return get<Program | null>(`/programs/${encodeURIComponent(slug)}`, null);
}

export async function getPosts(): Promise<Post[]> {
  return get<Post[]>('/posts', []);
}

export const listPosts = getPosts;

export async function getPost(slug: string): Promise<Post | null> {
  return get<Post | null>(`/posts/${encodeURIComponent(slug)}`, null);
}

export async function getSettings(): Promise<Record<string, string>> {
  return get<Record<string, string>>('/settings', {});
}

export async function getSlotImages(): Promise<Map<string, string>> {
  const obj = await get<Record<string, string>>('/slot-images', {});
  return new Map(Object.entries(obj));
}
