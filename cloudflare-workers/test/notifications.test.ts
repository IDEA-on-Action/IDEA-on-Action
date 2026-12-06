import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import notifications from '../src/handlers/api/notifications';
import { authMiddleware } from '../src/middleware/auth';
import type { AppType } from '../src/types';
import { createFakeDb, createState } from './helpers/fake-d1';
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
    db.prepare('DELETE FROM notifications'),
    db.prepare('DELETE FROM admins'),
    db.prepare('DELETE FROM users'),
    db.prepare("INSERT INTO users (id, email) VALUES ('u-admin', 'admin@example.com'), ('u-a', 'a@example.com'), ('u-b', 'b@example.com')"),
    db.prepare("INSERT INTO admins (id, user_id) VALUES ('a1', 'u-admin')"),
    db.prepare(`INSERT INTO notifications (id, user_id, title, message, type, read, read_at, metadata, created_at) VALUES
      ('n1', 'u-a', '제목 n1', '내용', 'system', 0, NULL, NULL, '2026-12-01 00:00:00'),
      ('n2', 'u-a', '제목 n2', '내용', 'info', 1, '2026-12-04 00:00:00', '{"link":"/orders/1"}', '2026-12-03 00:00:00'),
      ('n3', 'u-a', '제목 n3', NULL, 'system', 0, NULL, '깨진 값', '2026-12-02 00:00:00'),
      ('n4', 'u-b', '제목 n4', '내용', 'system', 0, NULL, NULL, '2026-12-05 00:00:00'),
      ('n5', 'u-b', '제목 n5', '내용', 'system', 1, NULL, NULL, '2026-12-04 00:00:00')`),
  ]);
});

async function call(path: string, user: string | null, init: { method?: string; body?: unknown } = {}, database: unknown = db) {
  const app = new Hono<AppType>();
  app.use('*', authMiddleware);
  app.route('/api/v1/notifications', notifications);
  const headers: Record<string, string> = user ? await bearer(user) : {};
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  return app.request(
    `/api/v1/notifications${path}`,
    { method: init.method ?? 'GET', headers, body: init.body === undefined ? undefined : JSON.stringify(init.body) },
    { DB: database, JWT_SECRET } as never
  );
}

const row = (id: string) => db.prepare('SELECT read, read_at FROM notifications WHERE id = ?').bind(id).first<{ read: number; read_at: string | null }>();
const count = async () => (await db.prepare('SELECT count(*) n FROM notifications').first<{ n: number }>())!.n;

describe('GET /api/v1/notifications', () => {
  it('토큰이 없으면 401 이다', async () => {
    expect((await call('', null)).status).toBe(401);
  });

  it('내 알림만 최신순 배열로 돌려준다', async () => {
    const res = await call('', 'u-a');
    expect(res.status).toBe(200);
    const body = await res.json() as Array<Record<string, unknown>>;
    expect(body.map((n) => n.id)).toEqual(['n2', 'n3', 'n1']);
    expect(body[0]).toMatchObject({ read: true, link: '/orders/1', user_id: 'u-a', type: 'info' });
    expect(body[1]).toMatchObject({ read: false, link: null, message: '' });
  });

  it('read 값만 1 이고 read_at 이 빈 알림도 읽음으로 본다', async () => {
    const body = await (await call('', 'u-b')).json() as Array<{ id: string; read: boolean }>;
    expect(body.find((n) => n.id === 'n5')!.read).toBe(true);
  });

  it('주소에 다른 사람의 user_id 를 넣어도 내 알림만 나온다', async () => {
    const body = await (await call('?user_id=u-b', 'u-a')).json() as Array<{ user_id: string }>;
    expect(body).toHaveLength(3);
    expect(body.every((n) => n.user_id === 'u-a')).toBe(true);
  });

  it('limit 은 1 이상 100 이하로 맞춘다', async () => {
    expect(await (await call('?limit=2', 'u-a')).json()).toHaveLength(2);
    expect(await (await call('?limit=-5', 'u-a')).json()).toHaveLength(3);
    expect(await (await call('?limit=abc', 'u-a')).json()).toHaveLength(3);
  });

  it('조회가 실패하면 500 이다', async () => {
    const failing = createFakeDb(createState({ fail: true }));
    expect((await call('', 'u-a', {}, failing)).status).toBe(500);
  });
});

describe('읽음 처리와 삭제', () => {
  it('내 알림을 읽음으로 바꾼다', async () => {
    expect((await call('/n1', 'u-a', { method: 'PATCH', body: { read: true } })).status).toBe(200);
    const after = await row('n1');
    expect(after!.read).toBe(1);
    expect(after!.read_at).not.toBeNull();
  });

  it('읽지 않음으로 되돌릴 수 있다', async () => {
    await call('/n2', 'u-a', { method: 'PATCH', body: { read: false } });
    expect(await row('n2')).toEqual({ read: 0, read_at: null });
  });

  it('남의 알림은 읽음 처리할 수 없다(404)', async () => {
    expect((await call('/n4', 'u-a', { method: 'PATCH', body: { read: true } })).status).toBe(404);
    expect(await row('n4')).toEqual({ read: 0, read_at: null });
  });

  it('read 값이 없으면 400 이다', async () => {
    expect((await call('/n1', 'u-a', { method: 'PATCH', body: {} })).status).toBe(400);
  });

  it('모두 읽음은 내 알림에만 적용된다', async () => {
    const res = await call('/mark-all-read', 'u-a', { method: 'POST', body: { user_id: 'u-b' } });
    expect(res.status).toBe(200);
    const mine = await db.prepare("SELECT count(*) n FROM notifications WHERE user_id = 'u-a' AND read = 1 AND read_at IS NOT NULL").first<{ n: number }>();
    expect(mine!.n).toBe(3);
    expect(await row('n4')).toEqual({ read: 0, read_at: null });
  });

  it('내 알림을 삭제한다', async () => {
    expect((await call('/n1', 'u-a', { method: 'DELETE' })).status).toBe(200);
    expect(await row('n1')).toBeNull();
  });

  it('남의 알림은 삭제할 수 없다(404)', async () => {
    expect((await call('/n4', 'u-a', { method: 'DELETE' })).status).toBe(404);
    expect(await row('n4')).not.toBeNull();
  });
});

describe('POST /api/v1/notifications', () => {
  const body = { user_id: 'u-b', type: 'system', title: '점검 안내', message: '내용', link: '/notices/1' };

  it('관리자가 아니면 403 이고 알림이 생기지 않는다', async () => {
    expect((await call('', 'u-a', { method: 'POST', body })).status).toBe(403);
    expect(await count()).toBe(5);
  });

  it('관리자는 다른 사용자에게 알림을 만든다', async () => {
    const res = await call('', 'u-admin', { method: 'POST', body });
    expect(res.status).toBe(201);
    const created = await res.json() as { id: string };
    expect(created).toMatchObject({ user_id: 'u-b', title: '점검 안내', link: '/notices/1', read: false });
    const saved = await db.prepare('SELECT metadata, read FROM notifications WHERE id = ?').bind(created.id).first();
    expect(saved).toEqual({ metadata: '{"link":"/notices/1"}', read: 0 });
  });

  it('만든 알림이 받는 사람의 목록에 나온다', async () => {
    await call('', 'u-admin', { method: 'POST', body });
    const list = await (await call('', 'u-b')).json() as Array<{ title: string; link: string | null }>;
    expect(list[0]).toMatchObject({ title: '점검 안내', link: '/notices/1' });
  });

  it('표가 받는 type 은 모두 만들 수 있다', async () => {
    for (const type of ['system', 'alert', 'info', 'warning', 'error']) {
      expect((await call('', 'u-admin', { method: 'POST', body: { ...body, type } })).status).toBe(201);
    }
  });

  it('type 이 목록에 없거나 title 이 비면 400 이다', async () => {
    expect((await call('', 'u-admin', { method: 'POST', body: { ...body, type: 'order' } })).status).toBe(400);
    expect((await call('', 'u-admin', { method: 'POST', body: { ...body, title: '  ' } })).status).toBe(400);
    expect(await count()).toBe(5);
  });
});
