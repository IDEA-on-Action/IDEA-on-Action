import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import cart from '../src/handlers/api/cart';
import { authMiddleware } from '../src/middleware/auth';
import type { AppType } from '../src/types';
import schema from './fixtures/prod-schema.json';
import { createRealDb } from './helpers/real-d1';
import { JWT_SECRET, bearer } from './helpers/token';

/** 장바구니 API 를 운영 표 구조(carts + cart_items) 그대로 돌려 본다. */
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
    db.prepare('DELETE FROM orders'),
    db.prepare('DELETE FROM cart_items'),
    db.prepare('DELETE FROM carts'),
    db.prepare('DELETE FROM service_packages'),
    db.prepare('DELETE FROM services'),
    db.prepare('DELETE FROM users'),
    db.prepare("INSERT INTO users (id, email) VALUES ('u-a', 'a@example.com'), ('u-b', 'b@example.com')"),
    db.prepare("INSERT INTO services (id, title, slug, price, status) VALUES ('s1', 'AI 컨설팅', 'ai', 1000, 'active'), ('s2', '숨김', 'hidden', 500, 'draft')"),
    db.prepare("INSERT INTO service_packages (id, service_id, name, price) VALUES ('p1', 's1', '프리미엄', 3000)"),
    // u-b 의 장바구니에 예전 데이터처럼 항목 하나가 들어 있다
    db.prepare("INSERT INTO carts (id, user_id, total_amount, created_at) VALUES ('c-b', 'u-b', 1000, '2025-11-21T04:01:53.211Z')"),
    db.prepare("INSERT INTO cart_items (id, cart_id, service_id, quantity, price) VALUES ('ci-b', 'c-b', 's1', 1, 1000)"),
  ]);
});

async function call(path: string, user: string | null, method = 'GET', body?: unknown) {
  const app = new Hono<AppType>();
  app.use('*', authMiddleware);
  app.route('/cart', cart);
  const headers: Record<string, string> = user ? await bearer(user) : {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return app.request(`/cart${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }, { DB: db, JWT_SECRET } as never);
}

type CartBody = { data: { items: Array<{ id: string; service_id: string; quantity: number; total_price: number; service_name: string }>; total_amount: number; item_count: number } };
const cartTotal = (user: string) => db.prepare('SELECT total_amount FROM carts WHERE user_id = ?').bind(user).first<{ total_amount: number }>();

describe('장바구니', () => {
  it('토큰이 없으면 401 이다', async () => {
    expect((await call('', null)).status).toBe(401);
    expect((await call('', null, 'POST', { service_id: 's1' })).status).toBe(401);
  });

  it('로그인한 사용자는 본인 장바구니만 본다', async () => {
    const res = await call('', 'u-b');
    expect(res.status).toBe(200);
    const body = (await res.json()) as CartBody;
    expect(body.data.items.map((i) => i.id)).toEqual(['ci-b']);
    expect(body.data.items[0].service_name).toBe('AI 컨설팅');
    expect(body.data.total_amount).toBe(1000);

    const other = (await (await call('', 'u-a')).json()) as CartBody;
    expect(other.data.item_count).toBe(0);
  });

  it('처음 담으면 장바구니를 만들고, 같은 상품을 다시 담으면 수량만 늘린다', async () => {
    expect((await call('', 'u-a', 'POST', { service_id: 's1', quantity: 2 })).status).toBe(201);
    expect((await call('', 'u-a', 'POST', { service_id: 's1' })).status).toBe(200);
    expect((await call('', 'u-a', 'POST', { service_id: 's1', package_id: 'p1' })).status).toBe(201);

    const body = (await (await call('', 'u-a')).json()) as CartBody;
    expect(body.data.item_count).toBe(2);
    expect(body.data.items.find((i) => i.service_id === 's1' && i.quantity === 3)).toBeTruthy();
    expect(body.data.total_amount).toBe(1000 * 3 + 3000);
    expect((await cartTotal('u-a'))?.total_amount).toBe(6000);
  });

  it('판매 중이 아닌 서비스, 다른 서비스의 패키지, 잘못된 수량은 받지 않는다', async () => {
    expect((await call('', 'u-a', 'POST', { service_id: 's2' })).status).toBe(404);
    expect((await call('', 'u-a', 'POST', { service_id: 's2', package_id: 'p1' })).status).toBe(404);
    expect((await call('', 'u-a', 'POST', { service_id: 's1', quantity: 0 })).status).toBe(400);
    expect((await call('', 'u-a', 'POST', { service_id: 's1', quantity: 1.5 })).status).toBe(400);
  });

  it('남의 장바구니 항목은 고치거나 지울 수 없다', async () => {
    expect((await call('/ci-b', 'u-a', 'PATCH', { quantity: 5 })).status).toBe(404);
    expect((await call('/ci-b', 'u-a', 'DELETE')).status).toBe(404);
    expect((await call('/ci-b', 'u-b', 'PATCH', { quantity: 5 })).status).toBe(200);
    expect((await cartTotal('u-b'))?.total_amount).toBe(5000);
    expect((await call('/ci-b', 'u-b', 'DELETE')).status).toBe(200);
    expect((await cartTotal('u-b'))?.total_amount).toBe(0);
  });

  it('비우기는 본인 항목만 지운다', async () => {
    await call('', 'u-a', 'POST', { service_id: 's1' });
    expect((await call('', 'u-a', 'DELETE')).status).toBe(200);
    const rows = await db.prepare('SELECT ci.id FROM cart_items ci JOIN carts c ON ci.cart_id = c.id').all<{ id: string }>();
    expect(rows.results.map((r) => r.id)).toEqual(['ci-b']);
  });

  it('체크아웃은 주문을 만들고 옮긴 항목을 비운다', async () => {
    await call('', 'u-a', 'POST', { service_id: 's1', quantity: 2 });
    await call('', 'u-a', 'POST', { service_id: 's1', package_id: 'p1' });

    const res = await call('/checkout', 'u-a', 'POST');
    expect(res.status).toBe(201);
    const body = (await res.json()) as { data: { id: string; order_number: string; user_id: string; final_amount: number } };
    expect(body.data.user_id).toBe('u-a');
    expect(body.data.final_amount).toBe(1000 * 2 + 3000);
    expect(body.data.order_number).toMatch(/^ORD-/);

    const items = await db.prepare('SELECT name, quantity, unit_price FROM order_items WHERE order_id = ? ORDER BY unit_price').bind(body.data.id).all();
    expect(items.results).toEqual([
      { name: 'AI 컨설팅', quantity: 2, unit_price: 1000 },
      { name: 'AI 컨설팅', quantity: 1, unit_price: 3000 },
    ]);
    const left = (await (await call('', 'u-a')).json()) as CartBody;
    expect(left.data.item_count).toBe(0);
    expect((await cartTotal('u-a'))?.total_amount).toBe(0);
  });

  it('빈 장바구니는 체크아웃할 수 없다', async () => {
    expect((await call('/checkout', 'u-a', 'POST')).status).toBe(400);
  });
});
