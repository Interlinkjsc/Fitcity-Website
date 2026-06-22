// erpAdminApi.ts — Admin READ + WRITE calls from web admin → FMS API.
// Base URL: ERP_API_URL (server-side env var, same as erpApi.ts).
// Auth: X-Admin-Key header matching WEB_ADMIN_KEY on both sides.
// Admin pages are already protected by password cookie; this key guards the FMS write endpoints.

import type { Branch, Program, Post } from './db';

const ERP_API = (import.meta.env.ERP_API_URL ?? '').replace(/\/+$/, '');
const ADMIN_KEY = import.meta.env.WEB_ADMIN_KEY ?? '';

// ── Internal helpers ──────────────────────────────────────────────────────────

async function apiFetch<T>(path: string, opts?: RequestInit): Promise<T> {
    const url = ERP_API + '/api/web' + path;
    const res = await fetch(url, {
        ...opts,
        headers: {
            Accept: 'application/json',
            'X-Admin-Key': ADMIN_KEY,
            ...(opts?.body ? { 'Content-Type': 'application/json' } : {}),
            ...(opts?.headers ?? {}),
        },
    });
    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`ERP Admin API ${url} → ${res.status}: ${text}`);
    }
    return res.json() as Promise<T>;
}

function jsonBody(data: unknown): { body: string } {
    return { body: JSON.stringify(data) };
}

// ── Branches ──────────────────────────────────────────────────────────────────

export async function getBranches(): Promise<Branch[]> {
    return apiFetch<Branch[]>('/branches');
}

export async function getBranchById(id: string): Promise<Branch | null> {
    try {
        return await apiFetch<Branch>('/branches-by-id/' + encodeURIComponent(id));
    } catch {
        return null;
    }
}

export interface BranchInput {
    id?: string;
    slug?: string;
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
    is_main?: number | boolean;
    published?: boolean;
}

export async function saveBranch(data: BranchInput): Promise<Branch> {
    if (data.id) {
        return apiFetch<Branch>('/admin/branches/' + encodeURIComponent(data.id), {
            method: 'PUT',
            ...jsonBody(data),
        });
    }
    return apiFetch<Branch>('/admin/branches', {
        method: 'POST',
        ...jsonBody(data),
    });
}

export async function deleteBranch(id: string): Promise<boolean> {
    try {
        await apiFetch('/admin/branches/' + encodeURIComponent(id), { method: 'DELETE' });
        return true;
    } catch {
        return false;
    }
}

// ── Programs ──────────────────────────────────────────────────────────────────

export async function getPrograms(): Promise<Program[]> {
    return apiFetch<Program[]>('/programs');
}

export async function getProgramById(id: string): Promise<Program | null> {
    try {
        return await apiFetch<Program>('/programs-by-id/' + encodeURIComponent(id));
    } catch {
        return null;
    }
}

export interface ProgramInput {
    id?: string;
    slug?: string;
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

export async function saveProgram(data: ProgramInput): Promise<Program> {
    if (data.id) {
        return apiFetch<Program>('/admin/programs/' + encodeURIComponent(data.id), {
            method: 'PUT',
            ...jsonBody(data),
        });
    }
    return apiFetch<Program>('/admin/programs', {
        method: 'POST',
        ...jsonBody(data),
    });
}

export async function deleteProgram(id: string): Promise<boolean> {
    try {
        await apiFetch('/admin/programs/' + encodeURIComponent(id), { method: 'DELETE' });
        return true;
    } catch {
        return false;
    }
}

// ── Posts ─────────────────────────────────────────────────────────────────────

export async function listPosts(): Promise<Post[]> {
    return apiFetch<Post[]>('/posts?all=1');
}

export async function getPostById(id: string): Promise<Post | null> {
    try {
        return await apiFetch<Post>('/posts-by-id/' + encodeURIComponent(id));
    } catch {
        return null;
    }
}

export interface PostInput {
    id?: string;
    slug?: string;
    title: string;
    excerpt?: string;
    body_md?: string;
    hero_key?: string;
    status?: 'draft' | 'published';
    tags?: string[];
}

export async function savePost(data: PostInput): Promise<Post> {
    if (data.id) {
        return apiFetch<Post>('/admin/posts/' + encodeURIComponent(data.id), {
            method: 'PUT',
            ...jsonBody(data),
        });
    }
    return apiFetch<Post>('/admin/posts', {
        method: 'POST',
        ...jsonBody(data),
    });
}

export async function deletePostById(id: string): Promise<boolean> {
    try {
        await apiFetch('/admin/posts/' + encodeURIComponent(id), { method: 'DELETE' });
        return true;
    } catch {
        return false;
    }
}

// ── Settings ──────────────────────────────────────────────────────────────────

export async function getSettings(): Promise<Record<string, string>> {
    return apiFetch<Record<string, string>>('/settings');
}

export async function setSettings(entries: Record<string, string>): Promise<Record<string, string>> {
    return apiFetch<Record<string, string>>('/admin/settings', {
        method: 'POST',
        ...jsonBody(entries),
    });
}
