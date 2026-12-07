import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import toss from '../src/handlers/payments/toss';
import subscription from '../src/handlers/payments/subscription';
import minuWebhook from '../src/handlers/minu/webhook';
import { authMiddleware } from '../src/middleware/auth';
import type { AppType } from '../src/types';
import schema from './fixtures/prod-schema.json';
import { createRealDb } from './helpers/real-d1';
import { JWT_SECRET, bearer } from './helpers/token';

/** 주문 결제·구독 조회·Minu 결제 웹훅을 운영 표 구조 그대로 돌려 본다. 토스 API 는 가짜 응답으로 대체한다. */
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
    db.prepare('DELETE FROM service_events'),
    db.prepare('DELETE FROM notifications'),
    db.prepare('DELETE FROM payments'),
    db.prepare('DELETE FROM subscriptions'),
    db.prepare('DELETE FROM subscription_plans'),
    db.prepare('DELETE FROM orders'),
    db.prepare('DELETE FROM profiles'),
    db.prepare('DELETE FROM users'),
    db.prepare("INSERT INTO users (id, email) VALUES ('u-a', 'a@example.com'), ('u-b', 'b@example.com')"),
    db.prepare("INSERT INTO profiles (id, email) VALUES ('u-a', 'a@example.com')"),
    // 할인이 있는 주문: 결제할 금액은 final_amount 다
    db.prepare("INSERT INTO orders (id, order_number, user_id, status, total_amount, final_amount) VALUES ('o-a', 'ORD-1', 'u-a', 'pending', 1200, 1000)"),
    db.prepare(`INSERT INTO subscription_plans (id, name, slug, tier, price_monthly, price_yearly, features, is_active, display_order) VALUES
      ('plan-basic', '베이직', 'basic', 'basic', 10000, 100000, '["a"]', 1, 1),
      ('plan-off', '중단', 'off', 'pro', 1, 1, '[]', 0, 2)`),
    db.prepare(`INSERT INTO subscriptions (id, user_id, plan_id, status, billing_cycle, current_period_start, current_period_end, created_at) VALUES
      ('sub-a', 'u-a', 'plan-basic', 'active', 'yearly', '2026-12-01', '2027-12-01', '2026-12-01 00:00:00')`),
  ]);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** 토스 API 응답을 흉내 낸다. */
function stubToss(ok: boolean, data: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(data), { status: ok ? 200 : 400 }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function call(router: Hono<AppType>, base: string, path: string, user: string | null, method = 'GET', body?: unknown) {
  const app = new Hono<AppType>();
  app.use('*', authMiddleware);
  app.route(base, router);
  const headers: Record<string, string> = user ? await bearer(user) : {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return app.request(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }, { DB: db, JWT_SECRET, TOSS_SECRET_KEY: 'test_sk' } as never);
}

const pay = (path: string, user: string | null, method = 'GET', body?: unknown) => call(toss, '/payments', path, user, method, body);
const subs = (path: string, user: string | null, method = 'GET', body?: unknown) => call(subscription, '/subscriptions', path, user, method, body);
const orderRow = () => db.prepare("SELECT status, payment_status, payment_method FROM orders WHERE id = 'o-a'").first();

describe('주문 결제 승인', () => {
  it('승인되면 결제를 기록하고 주문을 확정 상태로 바꾼다', async () => {
    stubToss(true, { method: '카드', card: { number: '1234' }, receipt: { url: 'https://receipt.example/1' } });
    const res = await pay('/confirm', 'u-a', 'POST', { paymentKey: 'pk-1', orderId: 'o-a', amount: 1000 });
    expect(res.status).toBe(200);

    expect(await orderRow()).toEqual({ status: 'confirmed', payment_status: 'completed', payment_method: '카드' });
    const payment = await db.prepare("SELECT status, method, amount, receipt_url, metadata FROM payments WHERE payment_key = 'pk-1'").first<Record<string, string | number>>();
    expect(payment).toMatchObject({ status: 'completed', method: '카드', amount: 1000, receipt_url: 'https://receipt.example/1' });
    expect(JSON.parse(payment!.metadata as string).card).toEqual({ number: '1234' });
  });

  it('토스가 거절하면 실패를 기록하고 주문은 그대로 둔다', async () => {
    stubToss(false, { message: '잔액 부족' });
    const res = await pay('/confirm', 'u-a', 'POST', { paymentKey: 'pk-2', orderId: 'o-a', amount: 1000 });
    expect(res.status).toBe(400);
    expect(await db.prepare("SELECT status, method, failure_reason FROM payments WHERE payment_key = 'pk-2'").first()).toEqual({ status: 'failed', method: 'unknown', failure_reason: '잔액 부족' });
    expect((await orderRow())?.status).toBe('pending');
  });

  it('금액은 할인 뒤 금액(final_amount)과 맞아야 하고, 남의 주문은 승인할 수 없다', async () => {
    const fetchMock = stubToss(true, {});
    expect((await pay('/confirm', 'u-a', 'POST', { paymentKey: 'pk-3', orderId: 'o-a', amount: 1200 })).status).toBe(400);
    expect((await pay('/confirm', 'u-b', 'POST', { paymentKey: 'pk-3', orderId: 'o-a', amount: 1000 })).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('주문 결제 취소', () => {
  beforeEach(async () => {
    await db.batch([
      db.prepare("UPDATE orders SET status = 'confirmed', payment_status = 'completed' WHERE id = 'o-a'"),
      db.prepare("INSERT INTO payments (id, order_id, user_id, payment_key, method, amount, status) VALUES ('p-a', 'o-a', 'u-a', 'pk-a', '카드', 1000, 'completed')"),
    ]);
  });

  it('전액 취소하면 결제와 주문을 환불 상태로 바꾼다', async () => {
    stubToss(true, { status: 'CANCELED' });
    expect((await pay('/cancel', 'u-a', 'POST', { paymentKey: 'pk-a', cancelReason: '단순 변심' })).status).toBe(200);
    expect(await db.prepare("SELECT status, refund_amount, refund_reason FROM payments WHERE id = 'p-a'").first()).toEqual({ status: 'refunded', refund_amount: 1000, refund_reason: '단순 변심' });
    expect(await orderRow()).toMatchObject({ status: 'refunded', payment_status: 'refunded' });
  });

  it('부분 취소는 환불 금액만 남기고 주문은 그대로 둔다', async () => {
    stubToss(true, { status: 'PARTIAL_CANCELED' });
    expect((await pay('/cancel', 'u-a', 'POST', { paymentKey: 'pk-a', cancelReason: '일부', cancelAmount: 300 })).status).toBe(200);
    expect((await db.prepare("SELECT refund_amount FROM payments WHERE id = 'p-a'").first())?.refund_amount).toBe(300);
    expect(await orderRow()).toMatchObject({ status: 'confirmed', payment_status: 'completed' });
  });

  it('부분 취소 뒤 남은 금액을 다시 취소할 수 있고, 환불 금액은 토스가 알려 준 남은 금액으로 계산한다', async () => {
    stubToss(true, { status: 'PARTIAL_CANCELED', balanceAmount: 700 });
    expect((await pay('/cancel', 'u-a', 'POST', { paymentKey: 'pk-a', cancelReason: '일부', cancelAmount: 300 })).status).toBe(200);
    expect(await db.prepare("SELECT status, refund_amount FROM payments WHERE id = 'p-a'").first()).toEqual({ status: 'completed', refund_amount: 300 });

    // 남은 700 보다 큰 금액은 받지 않는다
    expect((await pay('/cancel', 'u-a', 'POST', { paymentKey: 'pk-a', cancelReason: '나머지', cancelAmount: 701 })).status).toBe(400);

    stubToss(true, { status: 'CANCELED', balanceAmount: 0 });
    expect((await pay('/cancel', 'u-a', 'POST', { paymentKey: 'pk-a', cancelReason: '나머지', cancelAmount: 700 })).status).toBe(200);
    expect(await db.prepare("SELECT status, refund_amount FROM payments WHERE id = 'p-a'").first()).toEqual({ status: 'refunded', refund_amount: 1000 });
    expect(await orderRow()).toMatchObject({ status: 'refunded', payment_status: 'refunded' });
  });

  it('0, 음수, 소수, 결제 금액보다 큰 취소 금액은 토스에 보내기 전에 거절한다', async () => {
    const fetchMock = stubToss(true, { status: 'CANCELED', balanceAmount: 0 });
    for (const cancelAmount of [0, -100, 1.5, 1001, '500']) {
      const res = await pay('/cancel', 'u-a', 'POST', { paymentKey: 'pk-a', cancelReason: '잘못된 금액', cancelAmount });
      expect(res.status, String(cancelAmount)).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await db.prepare("SELECT status, refund_amount FROM payments WHERE id = 'p-a'").first()).toEqual({ status: 'completed', refund_amount: null });
  });
});

describe('결제 인텐트', () => {
  it('결제 주기에 맞는 요금을 돌려준다', async () => {
    const monthly = (await (await pay('/intent', 'u-a', 'POST', { planId: 'plan-basic' })).json()) as { amount: number; billingCycle: string };
    expect(monthly).toMatchObject({ amount: 10000, billingCycle: 'monthly' });
    const yearly = (await (await pay('/intent', 'u-a', 'POST', { planId: 'plan-basic', billingCycle: 'yearly' })).json()) as { amount: number };
    expect(yearly.amount).toBe(100000);
    expect((await pay('/intent', 'u-a', 'POST', { planId: 'plan-off' })).status).toBe(404);
  });
});

describe('구독 조회', () => {
  it('판매 중인 요금제만 월·연 요금과 함께 준다', async () => {
    const body = (await (await subs('/plans', null)).json()) as { plans: Array<{ id: string; price_yearly: number; features: string[] }> };
    expect(body.plans).toEqual([expect.objectContaining({ id: 'plan-basic', price_yearly: 100000, features: ['a'] })]);
  });

  it('현재 구독과 내역은 결제 주기에 맞는 요금을 price 로 준다', async () => {
    const current = (await (await subs('/current', 'u-a')).json()) as { subscription: { id: string; price: number; plan_name: string } };
    expect(current.subscription).toMatchObject({ id: 'sub-a', price: 100000, plan_name: '베이직' });
    const history = (await (await subs('/history', 'u-a')).json()) as { subscriptions: Array<{ id: string }> };
    expect(history.subscriptions.map((s) => s.id)).toEqual(['sub-a']);
    expect(((await (await subs('/current', 'u-b')).json()) as { subscription: null }).subscription).toBeNull();
  });

  it('구독 생성·취소·갱신 경로는 닫혀 있다', async () => {
    expect((await subs('', 'u-a', 'POST', { plan_id: 'plan-basic', billing_key_id: 'bk' })).status).toBe(404);
    expect((await subs('/sub-a/cancel', 'u-a', 'POST', {})).status).toBe(404);
    expect((await subs('/renew', 'u-a', 'POST', {})).status).toBe(404);
  });
});

describe('Minu 결제 웹훅', () => {
  async function send(event: unknown) {
    const payload = JSON.stringify(event);
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('minu-secret'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return minuWebhook.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-service-id': 'find', 'x-webhook-signature': `sha256=${sig}`, 'x-webhook-timestamp': new Date().toISOString() },
      body: payload,
    }, { DB: db, MINU_WEBHOOK_SECRET: 'minu-secret' } as never);
  }

  it('결제 이벤트는 service_events 와 알림에 남고 payments 에는 넣지 않는다', async () => {
    const res = await send({ id: 'evt-1', type: 'payment.succeeded', data: { user_id: 'u-a', payment_id: 'mp-1', amount: 5000, currency: 'KRW', status: 'paid' } });
    expect(res.status).toBeLessThan(300);

    const events = await db.prepare('SELECT service_id, event_type, payload FROM service_events').all<{ service_id: string; event_type: string; payload: string }>();
    expect(events.results).toHaveLength(1);
    expect(events.results[0]).toMatchObject({ service_id: 'find', event_type: 'payment.succeeded' });
    expect(JSON.parse(events.results[0].payload)).toMatchObject({ payment_id: 'mp-1', amount: 5000 });
    expect((await db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = 'u-a' AND type = 'info' AND json_extract(metadata, '$.category') = 'payment'").first())?.n).toBe(1);
    expect((await db.prepare('SELECT COUNT(*) AS n FROM payments').first())?.n).toBe(0);
  });
});
