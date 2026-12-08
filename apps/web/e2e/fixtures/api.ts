import { type APIRequestContext, request } from '@playwright/test';

/** API base the seeded stack listens on (includes `/api/v1`). */
export const API_URL = (
  process.env.E2E_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:4000/api/v1'
).replace(/\/$/, '');

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@servo.local';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'Servo@12345';

/** API request context signed in as the seeded admin (session cookies kept by the context). */
export async function adminApi(): Promise<APIRequestContext> {
  const api = await request.newContext({ baseURL: `${API_URL}/` });
  const res = await api.post('auth/login', {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  if (!res.ok()) throw new Error(`Admin login failed: ${res.status()} ${await res.text()}`);
  return api;
}

export interface SeedTable {
  id: string;
  name: string;
  qrToken: string;
  status: string;
}

/** A seeded table to order from (prefers a free one) via the staff `GET /tables` endpoint. */
export async function pickTable(): Promise<SeedTable> {
  const api = await adminApi();
  try {
    const res = await api.get('tables');
    if (!res.ok()) throw new Error(`GET /tables failed: ${res.status()}`);
    const tables = (await res.json()) as SeedTable[];
    const table = tables.find((t) => t.status === 'FREE') ?? tables[0];
    if (!table) throw new Error('No seeded tables');
    return table;
  } finally {
    await api.dispose();
  }
}
