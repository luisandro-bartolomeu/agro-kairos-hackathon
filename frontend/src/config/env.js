const rawBase = import.meta.env.VITE_API_BASE_URL;

export const API_BASE_URL = String(rawBase && rawBase.trim() ? rawBase : 'http://localhost:8000').replace(/\/+$/, '');

export const REQUEST_TIMEOUT_MS = 15000;
export const CATALOG_CACHE_TTL_MS = 60000;

export const DEMO_VIDEO_URL = 'https://youtu.be/ZNj6ia1qK0s';
export const DEMO_VIDEO_ID = 'ZNj6ia1qK0s';
export const DEMO_VIDEO_EMBED_URL = `https://www.youtube-nocookie.com/embed/${DEMO_VIDEO_ID}?rel=0`;
