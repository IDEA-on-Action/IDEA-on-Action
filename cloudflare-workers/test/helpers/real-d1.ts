import { Miniflare } from 'miniflare';

/**
 * 실제 SQLite 로 도는 D1. 쿼리가 없는 열을 읽으면 운영처럼 실패한다.
 * 문자열 비교로 흉내 내는 대역(fake-d1)은 이 부류의 오류를 잡지 못한다.
 */
export async function createRealDb(schema: string[]) {
  const mf = new Miniflare({
    modules: true,
    script: 'export default { fetch() { return new Response(null, { status: 404 }); } }',
    d1Databases: ['DB'],
  });
  const db = await mf.getD1Database('DB');
  for (const sql of schema) {
    await db.prepare(sql).run();
  }
  return { db, dispose: () => mf.dispose() };
}

/**
 * 운영 D1(idea-on-action-db)의 표 정의. 2026-12-06 에 sqlite_master 에서 읽은 것이다(주석만 뺐다).
 * 마이그레이션 파일과 다른 곳이 있어서 이것을 기준으로 쓴다:
 * user_roles 는 assigned_by·assigned_at 을 쓰고, admins 에는 is_active 가 있고,
 * notifications 는 data 대신 metadata 를 쓰며 type 값이 제한돼 있다.
 */
export const PROD_SCHEMA = [
  `CREATE TABLE users ( id TEXT PRIMARY KEY, email TEXT, name TEXT )`,
  `CREATE TABLE roles ( id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, description TEXT, permissions TEXT, created_at TEXT DEFAULT (datetime('now')) )`,
  `CREATE TABLE user_roles ( id TEXT PRIMARY KEY, user_id TEXT NOT NULL, role_id TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')), assigned_by TEXT, assigned_at TEXT DEFAULT (datetime('now')), UNIQUE(user_id, role_id) )`,
  `CREATE TABLE admins ( id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE, role TEXT NOT NULL DEFAULT 'admin', permissions TEXT, is_active INTEGER DEFAULT 1, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), email TEXT, is_super_admin INTEGER DEFAULT 0, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE )`,
  `CREATE TABLE notifications ( id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL, message TEXT, type TEXT DEFAULT 'system' CHECK (type IN ('system', 'alert', 'info', 'warning', 'error')), read INTEGER DEFAULT 0, read_at TEXT, metadata TEXT, created_at TEXT DEFAULT (datetime('now')) )`,
];
