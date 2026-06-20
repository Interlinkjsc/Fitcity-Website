// erpApi.ts — Thay thế db.ts (Cloudflare D1) bằng fetch từ ERP public API.
// ERP_API_URL set qua biến môi trường Cloudflare (Pages/Workers) hoặc .env.
// Ví dụ: ERP_API_URL=http://160.25.81.177

import type { Branch, Program, Post, Setting } from './db';

const ERP_API = (import.meta.env.ERP_API_URL ?? '').replace(/\/+$/, '');

async function apiFetch<T>(path: string): Promise<T> {
    const url = ERP_API + '/api/web' + path;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`ERP API ${url} → ${res.status}`);
    return res.json() as Promise<T>;
}

export async function getBranches(): Promise<Branch[]> {
    return apiFetch<Branch[]>('/branches');
}

export async function getBranch(slug: string): Promise<Branch | null> {
    try {
        return await apiFetch<Branch>('/branches/' + encodeURIComponent(slug));
    } catch {
        return null;
    }
}

export async function getPrograms(): Promise<Program[]> {
    return apiFetch<Program[]>('/programs');
}

export async function getProgram(slug: string): Promise<Program | null> {
    try {
        return await apiFetch<Program>('/programs/' + encodeURIComponent(slug));
    } catch {
        return null;
    }
}

export async function listPosts(): Promise<Post[]> {
    return apiFetch<Post[]>('/posts');
}

export async function getPost(slug: string): Promise<Post | null> {
    try {
        return await apiFetch<Post>('/posts/' + encodeURIComponent(slug));
    } catch {
        return null;
    }
}

export async function getSettings(): Promise<Record<string, string>> {
    return apiFetch<Record<string, string>>('/settings');
}

// getSlotImages không còn cần thiết — không có slot trong ERP, trả Map rỗng → fallback ảnh tĩnh
export async function getSlotImages(): Promise<Map<string, string>> {
    return new Map();
}
