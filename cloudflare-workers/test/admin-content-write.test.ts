import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import blog from '../src/handlers/api/blog';
import notices from '../src/handlers/api/notices';
import services from '../src/handlers/api/services';
import users from '../src/handlers/api/users';
import { authMiddleware } from '../src/middleware/auth';
import type { AppType } from '../src/types';
import schema from './fixtures/prod-schema.json';
import { createRealDb } from './helpers/real-d1';
import { JWT_SECRET, bearer } from './helpers/token';

/** 블로그·서비스·공지의 쓰기 경로와 프로필 저장을 운영 표 구조 그대로 돌려 본다. */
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
    db.prepare('DELETE FROM blog_post_tags'),
    db.prepare('DELETE FROM blog_posts'),
    db.prepare('DELETE FROM notices'),
    db.prepare('DELETE FROM services'),
    db.prepare('DELETE FROM user_profiles'),
    db.prepare('DELETE FROM admins'),
    db.prepare('DELETE FROM users'),
    db.prepare("INSERT INTO users (id, email) VALUES ('u-admin', 'admin@example.com'), ('u-a', 'a@example.com')"),
    db.prepare("INSERT INTO admins (id, user_id) VALUES ('a1', 'u-admin')"),
  ]);
});

async function call(path: string, user: string | null, method = 'GET', body?: unknown) {
  const app = new Hono<AppType>();
  app.use('*', authMiddleware);
  app.route('/blog', blog);
  app.route('/services', services);
  app.route('/notices', notices);
  app.route('/users', users);
  const headers: Record<string, string> = user ? await bearer(user) : {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return app.request(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }, { DB: db, JWT_SECRET } as never);
}

const one = <T>(sql: string) => db.prepare(sql).first<T>();
const count = async (table: string) => (await one<{ n: number }>(`SELECT count(*) n FROM ${table}`))!.n;

const WRITES: Array<[string, string, string, unknown]> = [
  ['블로그 글 생성', 'POST', '/blog/posts', { slug: 's', title: 't' }],
  ['블로그 글 수정', 'PATCH', '/blog/posts/x', { title: 't' }],
  ['블로그 글 삭제', 'DELETE', '/blog/posts/x', undefined],
  ['서비스 생성', 'POST', '/services', { title: 't' }],
  ['서비스 수정', 'PATCH', '/services/x', { title: 't' }],
  ['서비스 삭제', 'DELETE', '/services/x', undefined],
  ['공지 생성', 'POST', '/notices', { title: 't' }],
  ['공지 수정', 'PATCH', '/notices/x', { title: 't' }],
  ['공지 삭제', 'DELETE', '/notices/x', undefined],
];

describe('쓰기 경로의 권한', () => {
  it.each(WRITES)('%s: 토큰이 없으면 401, 관리자가 아니면 403 이다', async (_name, method, path, body) => {
    expect((await call(path, null, method, body)).status).toBe(401);
    expect((await call(path, 'u-a', method, body)).status).toBe(403);
  });

  it('관리자가 아닌 사용자의 요청으로는 아무것도 생기지 않는다', async () => {
    for (const [, method, path, body] of WRITES) await call(path, 'u-a', method, body);
    expect([await count('blog_posts'), await count('services'), await count('notices')]).toEqual([0, 0, 0]);
  });
});

describe('블로그 글', () => {
  it('관리자가 글을 만들면 작성자와 읽는 시간이 저장된다', async () => {
    const res = await call('/blog/posts', 'u-admin', 'POST', { slug: 'hello', title: '안녕', content: '본문', status: 'published', read_time: 3, title_ko: '무시' });
    expect(res.status).toBe(201);
    const row = await one<Record<string, unknown>>("SELECT title, author_id, reading_time, status, published_at FROM blog_posts WHERE slug = 'hello'");
    expect(row).toMatchObject({ title: '안녕', author_id: 'u-admin', reading_time: 3, status: 'published' });
    expect(row!.published_at).not.toBeNull();
  });

  it('글을 고치고 보관한다', async () => {
    const created = await (await call('/blog/posts', 'u-admin', 'POST', { slug: 'a', title: '처음' })).json() as { data: { id: string } };
    const id = created.data.id;
    const patched = await call(`/blog/posts/${id}`, 'u-admin', 'PATCH', { title: '고침', title_ko: '무시', read_time: 7 });
    expect(patched.status).toBe(200);
    expect(await one(`SELECT title, reading_time FROM blog_posts WHERE id = '${id}'`)).toEqual({ title: '고침', reading_time: 7 });
    // 삭제는 행을 지우지 않고 보관 상태로 바꾼다
    expect((await call(`/blog/posts/${id}`, 'u-admin', 'DELETE')).status).toBe(200);
    expect(await one(`SELECT status FROM blog_posts WHERE id = '${id}'`)).toEqual({ status: 'archived' });
  });
});

describe('서비스', () => {
  // 관리자 화면(CreateService)이 보내는 모양 그대로다: slug 가 없고 이름은 title 이다
  const form = { title: 'AI 컨설팅', description: '설명', category_id: null, price: 1000, status: 'draft', image_url: null, images: ['a.png'], features: [{ title: '기능', icon: 'Check' }], metrics: { users: 0 } };

  it('화면이 보내는 값으로 서비스를 만든다', async () => {
    const res = await call('/services', 'u-admin', 'POST', form);
    expect(res.status).toBe(201);
    const row = await one<Record<string, string>>('SELECT title, slug, price, images, features, metadata FROM services');
    expect(row).toMatchObject({ title: 'AI 컨설팅', price: 1000, images: '["a.png"]', metadata: '{"metrics":{"users":0}}' });
    expect(row!.slug).toMatch(/^ai-컨설팅-[0-9a-f]{8}$/);
    expect(JSON.parse(row!.features)).toEqual([{ title: '기능', icon: 'Check' }]);
  });

  it('이름이 같은 서비스를 두 번 만들어도 slug 가 겹치지 않는다', async () => {
    expect((await call('/services', 'u-admin', 'POST', form)).status).toBe(201);
    expect((await call('/services', 'u-admin', 'POST', form)).status).toBe(201);
    expect(await count('services')).toBe(2);
  });

  it('이름이 없으면 400 이다', async () => {
    expect((await call('/services', 'u-admin', 'POST', { description: 'x' })).status).toBe(400);
  });

  it('서비스를 고칠 때 metadata 의 다른 값은 남긴다', async () => {
    await db.prepare(`INSERT INTO services (id, title, slug, metadata) VALUES ('s1', '처음', 'first', '{"keep":1}')`).run();
    const res = await call('/services/s1', 'u-admin', 'PATCH', { title: '고침', images: ['b.png'], metrics: { users: 5 }, updated_at: 'x' });
    expect(res.status).toBe(200);
    const row = await one<Record<string, string>>("SELECT title, images, metadata FROM services WHERE id = 's1'");
    expect(row).toMatchObject({ title: '고침', images: '["b.png"]' });
    expect(JSON.parse(row!.metadata)).toEqual({ keep: 1, metrics: { users: 5 } });
  });

  it('서비스를 지우면 보관 상태가 된다', async () => {
    await db.prepare("INSERT INTO services (id, title, slug) VALUES ('s1', 't', 's')").run();
    expect((await call('/services/s1', 'u-admin', 'DELETE')).status).toBe(200);
    expect(await one("SELECT status FROM services WHERE id = 's1'")).toEqual({ status: 'archived' });
  });
});

describe('공지', () => {
  it('화면의 종류 값을 표가 받는 값으로 옮겨 저장한다', async () => {
    for (const [sent, saved] of [['info', 'general'], ['warning', 'important'], ['urgent', 'important'], ['maintenance', 'maintenance'], ['update', 'update']]) {
      const res = await call('/notices', 'u-admin', 'POST', { title: `공지 ${sent}`, content: '내용', type: sent, priority: 'high' });
      expect(res.status).toBe(201);
      expect(await one(`SELECT type, author_id FROM notices WHERE title = '공지 ${sent}'`)).toEqual({ type: saved, author_id: 'u-admin' });
    }
  });

  it('모르는 종류는 400 이고 저장하지 않는다', async () => {
    expect((await call('/notices', 'u-admin', 'POST', { title: 't', type: 'zz' })).status).toBe(400);
    expect(await count('notices')).toBe(0);
  });

  it('공지를 고치고 지운다', async () => {
    const created = await (await call('/notices', 'u-admin', 'POST', { title: '처음' })).json() as { data: { id: string } };
    const id = created.data.id;
    expect((await call(`/notices/${id}`, 'u-admin', 'PATCH', { title: '고침', type: 'urgent', priority: 'high', is_pinned: true })).status).toBe(200);
    expect(await one(`SELECT title, type, is_pinned FROM notices WHERE id = '${id}'`)).toEqual({ title: '고침', type: 'important', is_pinned: 1 });
    expect((await call(`/notices/${id}`, 'u-admin', 'PATCH', { type: 'zz' })).status).toBe(400);
    expect((await call(`/notices/${id}`, 'u-admin', 'DELETE')).status).toBe(200);
    expect(await count('notices')).toBe(0);
  });
});

describe('프로필 저장', () => {
  it('전화번호는 users 표에 저장한다(프로필이 없을 때와 있을 때)', async () => {
    expect((await call('/users/me/profile', 'u-a', 'PATCH', { bio: '소개', phone: '010-1111-2222' })).status).toBe(200);
    expect(await one("SELECT phone FROM users WHERE id = 'u-a'")).toEqual({ phone: '010-1111-2222' });
    expect(await one("SELECT bio FROM user_profiles WHERE user_id = 'u-a'")).toEqual({ bio: '소개' });

    expect((await call('/users/me/profile', 'u-a', 'PATCH', { bio: '바꿈', phone: '010-3333-4444' })).status).toBe(200);
    expect(await one("SELECT phone FROM users WHERE id = 'u-a'")).toEqual({ phone: '010-3333-4444' });
    expect(await one("SELECT bio FROM user_profiles WHERE user_id = 'u-a'")).toEqual({ bio: '바꿈' });
  });
});
