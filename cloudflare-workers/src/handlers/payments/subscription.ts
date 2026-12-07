/**
 * 구독 조회 핸들러
 *
 * 요금제·현재 구독·구독 내역 조회만 제공한다.
 * 구독 생성·취소·재개·플랜 변경·결제 수단 변경·갱신 경로는 닫았다(이슈 #70, 2026-12-07).
 * 운영 표 구조와 맞지 않아 항상 실패했고, 이 경로를 부르는 화면도 없었다.
 * price 는 구독의 결제 주기에 맞는 요금이다(subscription_plans 에는 price 열이 없고 월·연 요금이 따로 있다).
 * 정기결제 화면을 만들 때 운영 표 구조(subscriptions, subscription_payments, billing_keys)를 기준으로 다시 설계한다.
 */

import { Hono } from 'hono';
import { AppType } from '../../types';
import { requireAuth } from '../../middleware/auth';

const subscription = new Hono<AppType>();

/** features·limits 는 JSON 문자열로 저장돼 있다. 깨진 값이면 기본값을 돌려준다. */
function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || value === '') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

// 구독 플랜 목록 조회
subscription.get('/plans', async (c) => {
  const db = c.env.DB;

  try {
    const plans = await db
      .prepare(`
        SELECT id, name, slug, description, tier, price_monthly, price_yearly, currency,
               features, limits, is_featured, trial_days, display_order
        FROM subscription_plans
        WHERE is_active = 1
        ORDER BY display_order ASC, price_monthly ASC
      `)
      .all<Record<string, unknown>>();

    const parsedPlans = plans.results.map((plan) => ({
      ...plan,
      features: parseJson<unknown[]>(plan.features, []),
      limits: parseJson<Record<string, unknown> | null>(plan.limits, null),
    }));

    return c.json({ plans: parsedPlans });
  } catch (error) {
    console.error('구독 플랜 조회 오류:', error);
    return c.json({ error: '구독 플랜 조회 중 오류가 발생했습니다' }, 500);
  }
});

// 현재 구독 조회
subscription.get('/current', requireAuth, async (c) => {
  const db = c.env.DB;
  const auth = c.get('auth')!;

  try {
    const sub = await db
      .prepare(`
        SELECT s.*, sp.name as plan_name, sp.tier as plan_tier, CASE s.billing_cycle WHEN 'yearly' THEN sp.price_yearly ELSE sp.price_monthly END as price, sp.features
        FROM subscriptions s
        INNER JOIN subscription_plans sp ON s.plan_id = sp.id
        WHERE s.user_id = ? AND s.status IN ('active', 'trial')
        ORDER BY s.created_at DESC
        LIMIT 1
      `)
      .bind(auth.userId)
      .first<Record<string, unknown>>();

    if (!sub) {
      return c.json({ subscription: null });
    }

    return c.json({
      subscription: {
        ...sub,
        features: parseJson<unknown[]>(sub.features, []),
      },
    });
  } catch (error) {
    console.error('구독 조회 오류:', error);
    return c.json({ error: '구독 조회 중 오류가 발생했습니다' }, 500);
  }
});

// 구독 내역 조회
subscription.get('/history', requireAuth, async (c) => {
  const db = c.env.DB;
  const auth = c.get('auth')!;

  try {
    const subscriptions = await db
      .prepare(`
        SELECT s.*, sp.name as plan_name, sp.tier as plan_tier, CASE s.billing_cycle WHEN 'yearly' THEN sp.price_yearly ELSE sp.price_monthly END as price
        FROM subscriptions s
        INNER JOIN subscription_plans sp ON s.plan_id = sp.id
        WHERE s.user_id = ?
        ORDER BY s.created_at DESC
      `)
      .bind(auth.userId)
      .all();

    return c.json({ subscriptions: subscriptions.results });
  } catch (error) {
    console.error('구독 내역 조회 오류:', error);
    return c.json({ error: '구독 내역 조회 중 오류가 발생했습니다' }, 500);
  }
});

export default subscription;
