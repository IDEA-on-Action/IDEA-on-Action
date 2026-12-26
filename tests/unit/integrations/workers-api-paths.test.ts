/**
 * Workers API 주소 테스트
 *
 * 화면이 서버에 없는 주소를 불러 404 가 나던 문제의 재발을 막는다.
 * 기대 주소는 cloudflare-workers/src/index.ts 의 route 등록과 각 핸들러의 경로를 합친 값이다.
 *   - 결제: app.route('/api/v1/payments', toss) + toss.post('/confirm') ...
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { paymentsApi } from '@/integrations/cloudflare/client';

describe('Workers API 주소', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const calledPath = () => {
    const url = String(fetchMock.mock.calls[0][0]);
    return url.replace(/^https?:\/\/[^/]+/, '');
  };
  const calledMethod = () => fetchMock.mock.calls[0][1]?.method;

  it('결제 이력', async () => {
    await paymentsApi.history('token', { limit: 10 });
    expect(calledPath()).toBe('/api/v1/payments/history?limit=10');
    expect(calledMethod()).toBe('GET');
  });

  it('결제 승인', async () => {
    await paymentsApi.confirm('token', { paymentKey: 'k', orderId: 'o', amount: 1000 });
    expect(calledPath()).toBe('/api/v1/payments/confirm');
    expect(calledMethod()).toBe('POST');
  });

  it('빌링키 발급, 정기결제, 결제 취소', async () => {
    await paymentsApi.issueBillingKey('token', { authKey: 'a', customerKey: 'c' });
    expect(calledPath()).toBe('/api/v1/payments/billing-key');

    fetchMock.mockClear();
    await paymentsApi.subscriptionPayment('token', {
      billingKey: 'b',
      customerKey: 'c',
      amount: 1000,
      orderId: 'o',
      orderName: 'n',
    });
    expect(calledPath()).toBe('/api/v1/payments/subscription');

    fetchMock.mockClear();
    await paymentsApi.cancel('token', { paymentKey: 'k', cancelReason: 'r' });
    expect(calledPath()).toBe('/api/v1/payments/cancel');
  });

});
