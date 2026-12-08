import type { ApiConfig } from './config.ts';
import { MAX_QUANTITY, isId, type Product, type ShopGateway, type Id } from './shop.ts';

type Request = Readonly<{ method: 'GET' | 'POST'; url: string; data?: unknown; signal?: AbortSignal; timeout: number }>;
export type Transport = (request: Request) => Promise<Readonly<{ data: unknown; status: number }>>;

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

function safeImage(value: unknown): string | null {
  return typeof value === 'string' && /^https?:\/\/[^@\s]+$/i.test(value) ? value : null;
}

function product(raw: unknown, idHint?: Id): Product | null {
  const row = object(raw);
  if (!row || typeof row.name !== 'string' || !row.name.trim()) return null;
  const id = row.id ?? idHint;
  if (!isId(id)) return null;
  const price = typeof row.price === 'number' && Number.isFinite(row.price)
    ? String(row.price) : typeof row.price === 'string' ? row.price.trim() : '';
  return { id, name: row.name, price, image: safeImage(row.img), description: typeof row.description === 'string' ? row.description : '' };
}

export function createShopGateway(transport: Transport, config: ApiConfig | null): ShopGateway {
  async function call(method: Request['method'], path: string, data?: unknown, signal?: AbortSignal) {
    if (!config) throw new Error('The demo API is not configured.');
    try {
      const response = await transport({ method, url: config.base + path, data, signal, timeout: config.timeoutMs });
      if (response.status < 200 || response.status >= 300) throw new Error();
      return response;
    } catch {
      throw new Error('Could not reach the Coffee Shop API.');
    }
  }

  return {
    async signIn({ email, password }, signal) {
      if (!email.trim() || !password) throw new Error('Email and password are required.');
      const { data } = await call('POST', '/', { email: email.trim(), password }, signal);
      if (!Array.isArray(data)) throw new Error('Unexpected sign-in response.');
      if (!data.length) return null;
      const row = object(data[0]);
      if (!row || !isId(row.id) || typeof row.username !== 'string' || !row.username.trim()) {
        throw new Error('Unexpected sign-in response.');
      }
      return { id: row.id, username: row.username };
    },
    async menu(signal) {
      const { data } = await call('GET', '/menu', undefined, signal);
      if (!Array.isArray(data)) throw new Error('Unexpected menu response.');
      const seen = new Set<string>();
      return data.flatMap((row: unknown) => {
        const item = product(row);
        if (!item || seen.has(String(item.id))) return [];
        seen.add(String(item.id));
        return [item];
      });
    },
    async product(id, signal) {
      if (!isId(id)) throw new Error('Invalid product.');
      const { data } = await call('GET', '/menu/' + id, undefined, signal);
      const item = product(data, id);
      if (!item) throw new Error('Unexpected product response.');
      return item;
    },
    async submitOrder(id, user, quantity) {
      if (!isId(id) || !isId(user.id) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
        throw new Error('A signed-in user and a valid quantity are required.');
      }
      await call('POST', '/menu/' + id + '/order', { userId: user.id, quantity });
    },
    async feedback(input) {
      return (await call('POST', '/feedback', input)).status === 200;
    },
  };
}
