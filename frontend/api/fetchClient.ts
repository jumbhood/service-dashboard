'use client';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

// Client-side base URL — uses Next.js rewrite proxy
const CLIENT_BASE = '/api';

async function fetchClient<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const isServer = typeof window === 'undefined';
  const base = isServer ? API_BASE : CLIENT_BASE;
  const url = `${base}${path}`;

  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body?.message ?? res.statusText);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;

  return res.json();
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export default fetchClient;
