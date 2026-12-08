import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { authMiddleware, requireAuth, requireAdmin } from '../src/middleware/auth';
import type { AppType } from '../src/types';
import { createFakeDb, createState, type FakeState } from './helpers/fake-d1';
import * as jose from 'jose';
import { JWT_SECRET, bearer, clientToken } from './helpers/token';

/** 운영과 같은 순서: 전역 authMiddleware 뒤에 경로별 requireAuth, requireAdmin */
function call(path: string, state: FakeState, headers: Record<string, string> = {}, withDb = true) {
  const app = new Hono<AppType>();
  app.use('*', authMiddleware);
  app.get('/admin-only', requireAuth, requireAdmin, (c) => c.json({ ok: true }));
  app.get('/whoami', (c) => c.json({ isAdmin: c.get('auth')?.isAdmin ?? null }));
  const env = { JWT_SECRET, ...(withDb ? { DB: createFakeDb(state) } : {}) };
  return app.request(path, { headers }, env as never);
}

describe('관리자 판정은 admins 표에서 읽는다', () => {
  const admins = [
    { user_id: 'u-admin', role: 'admin', is_super_admin: 0 },
    { user_id: 'u-super', role: null, is_super_admin: 1 },
    { user_id: 'u-editor', role: 'editor', is_super_admin: 0 },
    { user_id: 'u-off', role: 'admin', is_super_admin: 1, is_active: 0 },
    { user_id: 'u-null', role: 'admin', is_super_admin: 0, is_active: null },
  ];

  it('역할이 없는 로그인 토큰이어도 admins 표에 행이 있으면 관리자 경로를 통과한다', async () => {
    const res = await call('/admin-only', createState({ admins }), await bearer('u-admin'));
    expect(res.status).toBe(200);
  });

  it('최고 관리자도 통과한다', async () => {
    const res = await call('/admin-only', createState({ admins }), await bearer('u-super'));
    expect(res.status).toBe(200);
  });

  it('admins 표에 행이 없는 사용자는 403 이다', async () => {
    const res = await call('/admin-only', createState({ admins }), await bearer('u-none'));
    expect(res.status).toBe(403);
  });

  it('비활성으로 바꾼 관리자는 403 이다', async () => {
    expect((await call('/admin-only', createState({ admins }), await bearer('u-off'))).status).toBe(403);
    expect((await call('/admin-only', createState({ admins }), await bearer('u-null'))).status).toBe(403);
  });

  it('admin 이 아닌 역할은 403 이다', async () => {
    const res = await call('/admin-only', createState({ admins }), await bearer('u-editor'));
    expect(res.status).toBe(403);
  });

  it('토큰에 isAdmin 을 스스로 적어 넣어도 관리자가 되지 않는다', async () => {
    const res = await call('/admin-only', createState({ admins }), await bearer('u-none', { isAdmin: true }));
    expect(res.status).toBe(403);
  });

  it('조회가 실패하면 관리자로 보지 않는다', async () => {
    const res = await call('/admin-only', createState({ admins, fail: true }), await bearer('u-admin'));
    expect(res.status).toBe(403);
  });

  it('토큰이 없으면 401 이고 표를 조회하지 않는다', async () => {
    const state = createState({ admins });
    expect((await call('/admin-only', state)).status).toBe(401);
    expect(state.queries).toHaveLength(0);
  });

  it('리프레시 토큰은 API 인증에 쓸 수 없다', async () => {
    const res = await call('/admin-only', createState({ admins }), await bearer('u-admin', { type: 'refresh' }));
    expect(res.status).toBe(401);
  });

  it('한 요청에서 표를 한 번만 조회한다', async () => {
    const state = createState({ admins });
    await call('/admin-only', state, await bearer('u-admin'));
    expect(state.queries).toHaveLength(1);
  });

  it('인증이 선택인 경로에서도 관리자 여부가 채워진다', async () => {
    const res = await call('/whoami', createState({ admins }), await bearer('u-admin'));
    expect(await res.json()).toEqual({ isAdmin: true });
  });

  it('DB 바인딩이 없으면 관리자가 아닌 것으로 둔다', async () => {
    const res = await call('/whoami', createState({ admins }), await bearer('u-admin'), false);
    expect(await res.json()).toEqual({ isAdmin: false });
  });
  it('외부 클라이언트용 액세스 토큰은 관리자 본인의 것이어도 인증되지 않는다', async () => {
    const state = createState({ admins });
    const res = await call('/admin-only', state, { Authorization: `Bearer ${await clientToken('u-admin')}` });
    expect(res.status).toBe(401);
    expect(state.queries).toHaveLength(0);
  });

  it('ID 토큰도 인증되지 않는다', async () => {
    const res = await call('/admin-only', createState({ admins }), { Authorization: `Bearer ${await clientToken('u-admin', 'id')}` });
    expect(res.status).toBe(401);
  });

  it('발급자가 다른 토큰은 인증되지 않는다', async () => {
    const other = await new jose.SignJWT({ sub: 'u-admin', type: 'access' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('1h')
      .setIssuer('someone-else')
      .sign(new TextEncoder().encode(JWT_SECRET));
    const res = await call('/admin-only', createState({ admins }), { Authorization: `Bearer ${other}` });
    expect(res.status).toBe(401);
  });

  it('type 이 없는 이메일 로그인 토큰도 세션으로 본다', async () => {
    const emailLogin = await new jose.SignJWT({ sub: 'u-admin', email: 'a@example.com', isAdmin: true })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setIssuedAt()
      .setExpirationTime('1h')
      .setIssuer('idea-on-action')
      .sign(new TextEncoder().encode(JWT_SECRET));
    const res = await call('/admin-only', createState({ admins }), { Authorization: `Bearer ${emailLogin}` });
    expect(res.status).toBe(200);
  });
});

describe('외부 클라이언트용 토큰은 사용자 세션으로 쓰지 못한다', () => {
  function app() {
    const a = new Hono<AppType>();
    a.use('*', authMiddleware);
    a.post('/oauth/revoke/all', requireAuth, (c) => c.json({ userId: c.get('auth')?.userId }));
    a.post('/auth/2fa/disable', (c) => c.json({ userId: c.get('auth')?.userId ?? null }));
    return a;
  }
  const req = (path: string, headers: Record<string, string>) =>
    app().request(path, { method: 'POST', headers }, { JWT_SECRET, DB: createFakeDb(createState({})) } as never);

  it('requireAuth 경로는 앱 액세스 토큰을 401 로 막는다', async () => {
    const res = await req('/oauth/revoke/all', { Authorization: `Bearer ${await clientToken('u-a')}` });
    expect(res.status).toBe(401);
  });

  it('인증이 선택인 경로에서도 앱 토큰으로는 사용자가 채워지지 않는다', async () => {
    const res = await req('/auth/2fa/disable', { Authorization: `Bearer ${await clientToken('u-a')}` });
    expect(await res.json()).toEqual({ userId: null });
  });

  it('자사 로그인 토큰은 그대로 통과한다', async () => {
    const res = await req('/oauth/revoke/all', await bearer('u-a'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ userId: 'u-a' });
  });
});
