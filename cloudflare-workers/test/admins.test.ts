import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import admins from '../src/handlers/api/admins';
import type { AppType } from '../src/types';
import { createFakeDb, createState, type AdminRow } from './helpers/fake-d1';
import { JWT_SECRET, token } from './helpers/token';

function call(rows: AdminRow[], headers: Record<string, string> = {}, fail = false) {
  const app = new Hono<AppType>();
  app.route('/api/v1/admins', admins);
  return app.request('/api/v1/admins/me', { headers }, { DB: createFakeDb(createState({ admins: rows, fail })), JWT_SECRET } as never);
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
    const res = await call(rows, { Authorization: `Bearer ${await token('u-admin', {}, 'other')}` });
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
