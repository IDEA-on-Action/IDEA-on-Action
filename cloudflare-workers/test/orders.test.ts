import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import orders from '../src/handlers/api/orders';
import { authMiddleware } from '../src/middleware/auth';
import type { AppType } from '../src/types';
import schema from './fixtures/prod-schema.json';
import { createRealDb } from './helpers/real-d1';
import { JWT_SECRET, bearer } from './helpers/token';

/** 주문 API 를 운영 표 구조 그대로 돌려 본다. */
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
    db.prepare('DELETE FROM order_items'),
    db.prepare('DELETE FROM payments'),
    db.prepare('DELETE FROM orders'),
    db.prepare('DELETE FROM services'),
    db.prepare('DELETE FROM admins'),
    db.prepare('DELETE FROM users'),
    db.prepare("INSERT INTO users (id, email) VALUES ('u-admin', 'admin@example.com'), ('u-a', 'a@example.com'), ('u-b', 'b@example.com')"),
    db.prepare("INSERT INTO admins (id, user_id) VALUES ('a1', 'u-admin')"),
    db.prepare("INSERT INTO services (id, title, slug, price, status) VALUES ('s1', 'AI 컨설팅', 'ai', 1000, 'active'), ('s2', '숨김', 'hidden', 500, 'draft')"),
    db.prepare(`INSERT INTO orders (id, order_number, user_id, status, total_amount, final_amount, created_at) VALUES
      ('o-a1', 'ORD-1', 'u-a', 'pending', 1000, 1000, '2026-12-01 00:00:00'),
      ('o-a2', 'ORD-2', 'u-a', 'confirmed', 2000, 2000, '2026-12-02 00:00:00'),
      ('o-b1', 'ORD-3', 'u-b', 'pending', 3000, 3000, '2026-12-03 00:00:00')`),
    db.prepare("INSERT INTO order_items (id, order_id, service_id, name, quantity, unit_price, total_price) VALUES ('i1', 'o-a1', 's1', 'AI 컨설팅', 1, 1000, 1000)"),
  ]);
});

async function call(path: string, user: string | null, method = 'GET', body?: unknown) {
  const app = new Hono<AppType>();
  app.use('*', authMiddleware);
  app.route('/orders', orders);
  const headers: Record<string, string> = user ? await bearer(user) : {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return app.request(`/orders${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }, { DB: db, JWT_SECRET } as never);
}

const order = (id: string) => db.prepare('SELECT status, payment_method, notes, cancelled_at, completed_at FROM orders WHERE id = ?').bind(id).first<Record<string, string | null>>();
type Listed = { data: Array<{ id: string; items: Array<{ service_name: string }> }> };

describe('주문 조회', () => {
  it('토큰이 없으면 401 이다', async () => {
    expect((await call('', null)).status).toBe(401);
    expect((await call('/o-a1', null)).status).toBe(401);
  });

  it('로그인한 사용자는 본인 주문만 본다', async () => {
    const res = await call('', 'u-a');
    expect(res.status).toBe(200);
    const body = await res.json() as Listed;
    expect(body.data.map((o) => o.id)).toEqual(['o-a2', 'o-a1']);
    expect(body.data[1].items[0].service_name).toBe('AI 컨설팅');
  });

  it('관리자는 모든 주문을 본다', async () => {
    const body = await (await call('', 'u-admin')).json() as Listed;
    expect(body.data.map((o) => o.id)).toEqual(['o-b1', 'o-a2', 'o-a1']);
    const filtered = await (await call('?status=pending', 'u-admin')).json() as Listed;
    expect(filtered.data.map((o) => o.id)).toEqual(['o-b1', 'o-a1']);
  });

  it('남의 주문 상세는 404 이고 관리자는 볼 수 있다', async () => {
    expect((await call('/o-b1', 'u-a')).status).toBe(404);
    expect((await call('/o-a1', 'u-a')).status).toBe(200);
    expect((await call('/o-b1', 'u-admin')).status).toBe(200);
  });
});

describe('주문 상태 변경', () => {
  it('주문한 사람은 본인 주문의 상태나 결제 수단을 바꿀 수 없다', async () => {
    expect((await call('/o-a1', 'u-a', 'PATCH', { status: 'confirmed' })).status).toBe(403);
    expect((await call('/o-a1', 'u-a', 'PATCH', { payment_method: 'card' })).status).toBe(403);
    expect(await order('o-a1')).toMatchObject({ status: 'pending', payment_method: null });
  });

  it('주문한 사람은 본인 주문의 메모만 고친다', async () => {
    expect((await call('/o-a1', 'u-a', 'PATCH', { notes: '오후 배송' })).status).toBe(200);
    expect(await order('o-a1')).toMatchObject({ status: 'pending', notes: '오후 배송' });
    expect((await call('/o-b1', 'u-a', 'PATCH', { notes: 'x' })).status).toBe(404);
  });

  it('관리자는 어느 주문이든 상태를 바꾼다', async () => {
    expect((await call('/o-b1', 'u-admin', 'PATCH', { status: 'completed', payment_method: 'card' })).status).toBe(200);
    const after = await order('o-b1');
    expect(after).toMatchObject({ status: 'completed', payment_method: 'card' });
    expect(after!.completed_at).not.toBeNull();
  });

  it('표가 받지 않는 상태는 400 이다', async () => {
    expect((await call('/o-b1', 'u-admin', 'PATCH', { status: 'paid' })).status).toBe(400);
    expect(await order('o-b1')).toMatchObject({ status: 'pending' });
  });
});

describe('주문 취소', () => {
  it('본인의 대기 중 주문만 취소한다', async () => {
    expect((await call('/o-a1', 'u-a', 'DELETE')).status).toBe(200);
    const after = await order('o-a1');
    expect(after!.status).toBe('cancelled');
    expect(after!.cancelled_at).not.toBeNull();
    expect((await call('/o-a2', 'u-a', 'DELETE')).status).toBe(400);
    expect((await call('/o-b1', 'u-a', 'DELETE')).status).toBe(404);
    expect(await order('o-b1')).toMatchObject({ status: 'pending' });
  });
});

describe('주문 생성', () => {
  it('판매 중인 서비스로 주문을 만든다', async () => {
    const res = await call('', 'u-b', 'POST', { items: [{ service_id: 's1', quantity: 2 }], notes: '메모' });
    expect(res.status).toBe(201);
    const created = await res.json() as { data: { id: string } };
    const row = await db.prepare('SELECT order_number, user_id, status, total_amount, final_amount FROM orders WHERE id = ?').bind(created.data.id).first<Record<string, unknown>>();
    expect(row).toMatchObject({ user_id: 'u-b', status: 'pending', total_amount: 2000, final_amount: 2000 });
    expect(row!.order_number).toMatch(/^ORD-\d{8}-\d{6}-[0-9A-F]{4}$/);
    expect(await db.prepare('SELECT name, service_title, quantity, total_price FROM order_items WHERE order_id = ?').bind(created.data.id).first())
      .toEqual({ name: 'AI 컨설팅', service_title: 'AI 컨설팅', quantity: 2, total_price: 2000 });
  });

  it('판매 중이 아닌 서비스나 빈 주문은 400 이다', async () => {
    expect((await call('', 'u-b', 'POST', { items: [{ service_id: 's2' }] })).status).toBe(400);
    expect((await call('', 'u-b', 'POST', { items: [] })).status).toBe(400);
  });
});
