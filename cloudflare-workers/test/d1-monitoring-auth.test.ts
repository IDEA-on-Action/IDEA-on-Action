import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import d1Monitoring from '../src/handlers/monitoring/d1';
import type { AppType } from '../src/types';
import { createFakeDb, createState, type AdminRow } from './helpers/fake-d1';
import { JWT_SECRET, token } from './helpers/token';

/**
 * /monitoring/d1 은 운영 DB 의 표 이름과 행 수를 돌려준다.
 * 인증 없이 열려 있던 것을 관리자 전용으로 바꿨다(2026-12-26).
 */
const rows: AdminRow[] = [{ user_id: 'u-admin', role: 'admin', is_super_admin: 0 }];

function call(path: string, init: RequestInit = {}) {
  const app = new Hono<AppType>();
  app.route('/monitoring/d1', d1Monitoring);
  return app.request(`/monitoring/d1${path}`, init, { DB: createFakeDb(createState({ admins: rows })), JWT_SECRET } as never);
}

const targets: Array<[string, string]> = [
  ['GET', ''],
  ['GET', '/tables'],
  ['GET', '/health'],
  ['POST', '/record'],
];

describe('/monitoring/d1 인증', () => {
  for (const [method, path] of targets) {
    it(`${method} ${path || '/'} 는 토큰이 없으면 401 이다`, async () => {
      expect((await call(path, { method })).status).toBe(401);
    });

    it(`${method} ${path || '/'} 는 관리자가 아니면 403 이다`, async () => {
      const res = await call(path, { method, headers: { Authorization: `Bearer ${await token('u-none')}` } });
      expect(res.status).toBe(403);
    });
  }

  it('관리자는 인증 단계를 통과한다', async () => {
    const res = await call('/health', { headers: { Authorization: `Bearer ${await token('u-admin')}` } });
    expect([401, 403]).not.toContain(res.status);
  });
});
