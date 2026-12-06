import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import * as jose from 'jose';
import admins from '../src/handlers/api/admins';
import type { AppType } from '../src/types';

const JWT_SECRET = 'test-secret';

type AdminRow = { user_id: string; role: string | null; is_super_admin: number | null };

/** 핸들러가 쓰는 쿼리만 흉내 내는 D1 대역 */
function createFakeDb(rows: AdminRow[], fail = false) {
  const statement = (sql: string, params: unknown[] = []) => ({
    bind: (...bound: unknown[]) => statement(sql, bound),
    async first() {
      if (fail) throw new Error('D1 오류');
      if (!sql.includes('FROM admins WHERE user_id = ?')) throw new Error(`예상하지 못한 쿼리: ${sql}`);
      return rows.find((r) => r.user_id === params[0]) ?? null;
    },
  });
  return { prepare: (sql: string) => statement(sql) };
}

async function token(sub: string, secret = JWT_SECRET) {
  return new jose.SignJWT({ sub, email: `${sub}@example.com` })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(secret));
}

function call(rows: AdminRow[], headers: Record<string, string> = {}, fail = false) {
  const app = new Hono<AppType>();
  app.route('/api/v1/admins', admins);
  return app.request('/api/v1/admins/me', { headers }, { DB: createFakeDb(rows, fail), JWT_SECRET } as never);
}

describe('GET /api/v1/admins/me', () => {
  const rows: AdminRow[] = [
    { user_id: 'u-admin', role: 'admin', is_super_admin: 0 },
    { user_id: 'u-super', role: 'admin', is_super_admin: 1 },
    { user_id: 'u-editor', role: 'editor', is_super_admin: 0 },
    { user_id: 'u-null', role: null, is_super_admin: null },
  ];

  it('토큰이 없으면 401 이다', async () => {
    expect((await call(rows)).status).toBe(401);
  });

  it('다른 비밀값으로 서명한 토큰은 401 이다', async () => {
    const res = await call(rows, { Authorization: `Bearer ${await token('u-admin', 'other')}` });
    expect(res.status).toBe(401);
  });

  it('admins 표에 행이 없는 사용자는 관리자가 아니다', async () => {
    const res = await call(rows, { Authorization: `Bearer ${await token('u-none')}` });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ isAdmin: false, role: null });
  });

  it('행이 있으면 역할을 돌려준다', async () => {
    const res = await call(rows, { Authorization: `Bearer ${await token('u-admin')}` });
    expect(await res.json()).toEqual({ isAdmin: true, role: 'admin' });
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('is_super_admin 이 1 이면 super_admin 이다', async () => {
    const res = await call(rows, { Authorization: `Bearer ${await token('u-super')}` });
    expect(await res.json()).toEqual({ isAdmin: true, role: 'super_admin' });
  });

  it('역할이 비어 있는 행은 admin 으로 본다(표의 기본값과 같다)', async () => {
    const res = await call(rows, { Authorization: `Bearer ${await token('u-null')}` });
    expect(await res.json()).toEqual({ isAdmin: true, role: 'admin' });
  });

  it('admin 과 super_admin 이 아닌 역할은 관리자가 아니다', async () => {
    const res = await call(rows, { Authorization: `Bearer ${await token('u-editor')}` });
    expect(await res.json()).toEqual({ isAdmin: false, role: 'editor' });
  });

  it('조회가 실패하면 500 이고 관리자로 판정하지 않는다', async () => {
    const res = await call(rows, { Authorization: `Bearer ${await token('u-admin')}` }, true);
    expect(res.status).toBe(500);
    expect((await res.json() as { isAdmin?: boolean }).isAdmin).toBeUndefined();
  });
});
