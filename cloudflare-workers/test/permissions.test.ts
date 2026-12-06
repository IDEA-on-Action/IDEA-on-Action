import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import permissions from '../src/handlers/api/permissions';
import { authMiddleware } from '../src/middleware/auth';
import type { AppType } from '../src/types';
import { PROD_SCHEMA, createRealDb } from './helpers/real-d1';
import { JWT_SECRET, bearer } from './helpers/token';

let db: D1Database;
let dispose: () => Promise<void>;

beforeAll(async () => {
  ({ db, dispose } = await createRealDb(PROD_SCHEMA));
});

afterAll(async () => {
  await dispose();
});

beforeEach(async () => {
  await db.batch([
    db.prepare('DELETE FROM user_roles'),
    db.prepare('DELETE FROM roles'),
    db.prepare('DELETE FROM users'),
    db.prepare('DELETE FROM admins'),
    db.prepare("INSERT INTO users (id, email, name) VALUES ('u-admin', 'admin@example.com', '관리자'), ('u-a', 'a@example.com', '사용자')"),
    db.prepare("INSERT INTO admins (id, user_id) VALUES ('a1', 'u-admin')"),
    // 운영과 같은 모양: 처음부터 있는 역할은 permissions 가 비어 있다
    db.prepare("INSERT INTO roles (id, name) VALUES ('r-admin', 'admin'), ('r-manager', 'manager'), ('r-user', 'user'), ('r-viewer', 'viewer')"),
    db.prepare(`INSERT INTO roles (id, name, description, permissions) VALUES ('r-custom', 'blogger', '글쓴이', '["blog:read","blog:write"]')`),
    db.prepare("INSERT INTO roles (id, name, permissions) VALUES ('r-broken', 'broken', '깨진 값')"),
    db.prepare("INSERT INTO user_roles (id, user_id, role_id, assigned_by, assigned_at) VALUES ('ur1', 'u-a', 'r-custom', 'u-admin', '2026-12-01 00:00:00'), ('ur2', 'u-a', 'r-viewer', NULL, '2026-12-02 00:00:00')"),
  ]);
});

async function call(path: string, user: string | null, init: { method?: string; body?: unknown } = {}) {
  const app = new Hono<AppType>();
  app.use('*', authMiddleware);
  app.route('/api/v1/permissions', permissions);
  const headers: Record<string, string> = user ? await bearer(user) : {};
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  return app.request(
    `/api/v1/permissions${path}`,
    { method: init.method ?? 'GET', headers, body: init.body === undefined ? undefined : JSON.stringify(init.body) },
    { DB: db, JWT_SECRET } as never
  );
}

type RoleOut = { id: string; name: string; permissions: string[]; is_system: boolean; granted_at?: string; granted_by?: string | null; granted_by_name?: string | null };

describe('GET /api/v1/permissions/users/:userId/roles', () => {
  it('관리자가 아니면 403 이다', async () => {
    expect((await call('/users/u-a/roles', 'u-a')).status).toBe(403);
  });

  it('사용자의 역할을 최근에 받은 순서로 돌려준다', async () => {
    const res = await call('/users/u-a/roles', 'u-admin');
    expect(res.status).toBe(200);
    const { roles } = await res.json() as { roles: RoleOut[] };
    expect(roles.map((r) => r.name)).toEqual(['viewer', 'blogger']);
    expect(roles[1]).toMatchObject({
      permissions: ['blog:read', 'blog:write'],
      is_system: false,
      granted_at: '2026-12-01 00:00:00',
      granted_by: 'u-admin',
      granted_by_name: '관리자',
    });
  });

  it('permissions 가 비어 있는 역할은 빈 배열로 돌려준다', async () => {
    const { roles } = await (await call('/users/u-a/roles', 'u-admin')).json() as { roles: RoleOut[] };
    expect(roles[0]).toMatchObject({ name: 'viewer', permissions: [], is_system: true, granted_by: null });
  });

  it('역할이 없는 사용자는 빈 목록이다', async () => {
    const res = await call('/users/u-none/roles', 'u-admin');
    expect(await res.json()).toEqual({ roles: [] });
  });
});

describe('GET /api/v1/permissions/roles', () => {
  it('시스템 역할을 앞에 두고 이름순으로 돌려준다', async () => {
    const res = await call('/roles', 'u-admin');
    expect(res.status).toBe(200);
    const { roles } = await res.json() as { roles: RoleOut[] };
    expect(roles.map((r) => [r.name, r.is_system])).toEqual([
      ['admin', true], ['manager', true], ['user', true], ['viewer', true], ['blogger', false], ['broken', false],
    ]);
    expect(roles.find((r) => r.name === 'broken')!.permissions).toEqual([]);
  });
});

describe('GET /api/v1/permissions/me', () => {
  it('내 역할과 권한을 모아 돌려준다', async () => {
    const res = await call('/me', 'u-a');
    expect(res.status).toBe(200);
    const body = await res.json() as { isAdmin: boolean; roles: RoleOut[]; permissions: string[] };
    expect(body.isAdmin).toBe(false);
    expect(body.roles.map((r) => r.name).sort()).toEqual(['blogger', 'viewer']);
    expect(body.permissions.sort()).toEqual(['blog:read', 'blog:write']);
  });

  it('역할이 없어도 실패하지 않는다', async () => {
    const res = await call('/me', 'u-admin');
    expect(await res.json()).toMatchObject({ isAdmin: true, roles: [], permissions: [] });
  });
});

describe('역할 만들기, 고치기, 지우기', () => {
  it('새 역할을 만든다', async () => {
    const res = await call('/roles', 'u-admin', { method: 'POST', body: { name: 'support', description: '상담', permissions: ['orders:read'] } });
    expect(res.status).toBe(201);
    const row = await db.prepare("SELECT permissions FROM roles WHERE name = 'support'").first<{ permissions: string }>();
    expect(row!.permissions).toBe('["orders:read"]');
  });

  it('시스템 역할 이름으로는 만들 수 없다', async () => {
    for (const name of ['admin', 'manager', 'user', 'viewer', 'super_admin', 'editor']) {
      expect((await call('/roles', 'u-admin', { method: 'POST', body: { name, permissions: [] } })).status).toBe(400);
    }
  });

  it('직접 만든 역할을 고친다', async () => {
    const res = await call('/roles/r-custom', 'u-admin', { method: 'PATCH', body: { description: '바꿈', permissions: ['blog:read'] } });
    expect(res.status).toBe(200);
    const row = await db.prepare("SELECT description, permissions FROM roles WHERE id = 'r-custom'").first();
    expect(row).toEqual({ description: '바꿈', permissions: '["blog:read"]' });
  });

  it('시스템 역할은 고치거나 지울 수 없다', async () => {
    expect((await call('/roles/r-admin', 'u-admin', { method: 'PATCH', body: { description: 'x' } })).status).toBe(403);
    expect((await call('/roles/r-viewer', 'u-admin', { method: 'DELETE' })).status).toBe(403);
    expect(await db.prepare("SELECT count(*) n FROM roles WHERE id IN ('r-admin', 'r-viewer')").first()).toEqual({ n: 2 });
  });

  it('이름을 시스템 역할 이름으로 바꿀 수 없다', async () => {
    expect((await call('/roles/r-custom', 'u-admin', { method: 'PATCH', body: { name: 'admin' } })).status).toBe(400);
  });

  it('역할을 지우면 부여 기록도 지운다', async () => {
    expect((await call('/roles/r-custom', 'u-admin', { method: 'DELETE' })).status).toBe(200);
    expect(await db.prepare("SELECT count(*) n FROM user_roles WHERE role_id = 'r-custom'").first()).toEqual({ n: 0 });
  });

  it('없는 역할은 404 이다', async () => {
    expect((await call('/roles/zz', 'u-admin', { method: 'PATCH', body: { description: 'x' } })).status).toBe(404);
    expect((await call('/roles/zz', 'u-admin', { method: 'DELETE' })).status).toBe(404);
  });

  it('관리자가 아니면 만들 수 없다', async () => {
    expect((await call('/roles', 'u-a', { method: 'POST', body: { name: 'x', permissions: [] } })).status).toBe(403);
  });
});

describe('역할 부여와 회수', () => {
  it('역할을 부여하면 부여한 사람이 기록된다', async () => {
    const res = await call('/users/u-admin/roles', 'u-admin', { method: 'POST', body: { role_id: 'r-custom' } });
    expect(res.status).toBe(201);
    const row = await db.prepare("SELECT assigned_by FROM user_roles WHERE user_id = 'u-admin' AND role_id = 'r-custom'").first();
    expect(row).toEqual({ assigned_by: 'u-admin' });
  });

  it('이미 부여한 역할은 409, 없는 역할은 404 이다', async () => {
    expect((await call('/users/u-a/roles', 'u-admin', { method: 'POST', body: { role_id: 'r-custom' } })).status).toBe(409);
    expect((await call('/users/u-a/roles', 'u-admin', { method: 'POST', body: { role_id: 'zz' } })).status).toBe(404);
  });

  it('역할을 회수한다', async () => {
    expect((await call('/users/u-a/roles/r-custom', 'u-admin', { method: 'DELETE' })).status).toBe(200);
    expect(await db.prepare("SELECT count(*) n FROM user_roles WHERE user_id = 'u-a'").first()).toEqual({ n: 1 });
  });
});
