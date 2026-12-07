import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import toss from '../src/handlers/payments/toss';
import { authMiddleware } from '../src/middleware/auth';
import type { AppType } from '../src/types';
import schema from './fixtures/prod-schema.json';
import { createRealDb } from './helpers/real-d1';
import { JWT_SECRET, bearer } from './helpers/token';

/**
 * 결제 이력 조회를 운영 표 구조 그대로 돌려 본다.
 * 조회문이 주문 표에 없는 칸(order_name)을 읽어 항상 500 이던 문제의 재발을 막는다.
 */
let db: D1Database;
let dispose: () => Promise<void>;

beforeAll(async () => {
  ({ db, dispose } = await createRealDb(schema.objects.map((o) => o.sql)));
}, 60_000);

afterAll(async () => {
  await dispose();
});

beforeEach(async () => {
  await db.batch([
    db.prepare('DELETE FROM payments'),
    db.prepare('DELETE FROM orders'),
    db.prepare('DELETE FROM users'),
    db.prepare("INSERT INTO users (id, email) VALUES ('u-a', 'a@example.com'), ('u-b', 'b@example.com')"),
    db.prepare(`INSERT INTO orders (id, order_number, user_id, status, total_amount, final_amount) VALUES
      ('o-a1', 'ORD-1', 'u-a', 'completed', 1000, 1000),
      ('o-a2', 'ORD-3', 'u-a', 'pending', 500, 500),
      ('o-b1', 'ORD-2', 'u-b', 'completed', 3000, 3000)`),
    db.prepare(`INSERT INTO payments (id, order_id, user_id, method, provider, amount, status, created_at) VALUES
      ('p-a1', 'o-a1', 'u-a', 'card', 'toss', 1000, 'completed', '2026-12-01 00:00:00'),
      ('p-a2', 'o-a2', 'u-a', 'card', 'toss', 500, 'failed', '2026-12-02 00:00:00'),
      ('p-b1', 'o-b1', 'u-b', 'card', 'toss', 3000, 'completed', '2026-12-03 00:00:00')`),
  ]);
});

async function history(user: string | null, query = '') {
  const app = new Hono<AppType>();
  app.use('*', authMiddleware);
  app.route('/payments', toss);
  const headers: Record<string, string> = user ? await bearer(user) : {};
  return app.request(`/payments/history${query}`, { headers }, { DB: db, JWT_SECRET } as never);
}

type Body = { payments: Array<{ id: string; order_number: string }>; total: number; limit: number; offset: number };

describe('결제 이력 조회', () => {
  it('토큰이 없으면 401 이다', async () => {
    expect((await history(null)).status).toBe(401);
  });

  it('본인 결제만 최신순으로 주고, 주문 번호를 함께 준다', async () => {
    const res = await history('u-a');
    expect(res.status).toBe(200);
    const body = (await res.json()) as Body;
    expect(body.payments.map((p) => p.id)).toEqual(['p-a2', 'p-a1']);
    expect(body.payments.map((p) => p.order_number)).toEqual(['ORD-3', 'ORD-1']);
    expect(body.total).toBe(2);
  });

  it('limit 과 offset 을 따른다', async () => {
    const body = (await (await history('u-a', '?limit=1&offset=1')).json()) as Body;
    expect(body.payments.map((p) => p.id)).toEqual(['p-a1']);
    expect(body).toMatchObject({ total: 2, limit: 1, offset: 1 });
  });
});
