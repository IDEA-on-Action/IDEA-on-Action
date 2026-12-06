/**
 * 핸들러가 쓰는 쿼리만 흉내 내는 D1 대역.
 * 모르는 쿼리는 예외를 던져서, 쿼리가 바뀌면 테스트가 바로 실패하게 한다.
 */

export type AdminRow = { user_id: string; role: string | null; is_super_admin: number | null };
export type NotificationRow = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  data: string | null;
  read_at: string | null;
  created_at: string;
};

export type FakeState = {
  admins: AdminRow[];
  notifications: NotificationRow[];
  /** true 이면 모든 쿼리가 실패한다 */
  fail?: boolean;
  /** 실행된 쿼리 기록 */
  queries: string[];
};

export function createState(init: Partial<FakeState> = {}): FakeState {
  return { admins: [], notifications: [], queries: [], ...init };
}

type Result = { first?: unknown; results?: unknown[]; changes?: number };

export function createFakeDb(state: FakeState) {
  const run = (sql: string, p: unknown[]): Result => {
    state.queries.push(sql);
    if (state.fail) throw new Error('D1 오류');
    const n = state.notifications;

    if (sql === 'SELECT role, is_super_admin FROM admins WHERE user_id = ?') {
      return { first: state.admins.find((r) => r.user_id === p[0]) ?? null };
    }
    if (sql === 'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?') {
      const rows = n
        .filter((r) => r.user_id === p[0])
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, p[1] as number);
      return { results: rows };
    }
    if (sql === "UPDATE notifications SET read_at = datetime('now') WHERE user_id = ? AND read_at IS NULL") {
      const hit = n.filter((r) => r.user_id === p[0] && r.read_at === null);
      hit.forEach((r) => { r.read_at = 'now'; });
      return { changes: hit.length };
    }
    if (sql === "UPDATE notifications SET read_at = datetime('now') WHERE id = ? AND user_id = ?") {
      const hit = n.filter((r) => r.id === p[0] && r.user_id === p[1]);
      hit.forEach((r) => { r.read_at = 'now'; });
      return { changes: hit.length };
    }
    if (sql === 'UPDATE notifications SET read_at = NULL WHERE id = ? AND user_id = ?') {
      const hit = n.filter((r) => r.id === p[0] && r.user_id === p[1]);
      hit.forEach((r) => { r.read_at = null; });
      return { changes: hit.length };
    }
    if (sql === 'DELETE FROM notifications WHERE id = ? AND user_id = ?') {
      const before = n.length;
      state.notifications = n.filter((r) => !(r.id === p[0] && r.user_id === p[1]));
      return { changes: before - state.notifications.length };
    }
    if (sql.startsWith('INSERT INTO notifications (id, user_id, type, title, message, data, created_at)')) {
      const [id, user_id, type, title, message, data, created_at] = p as string[];
      n.push({ id, user_id, type, title, message, data: data ?? null, read_at: null, created_at });
      return { changes: 1 };
    }
    throw new Error(`예상하지 못한 쿼리: ${sql}`);
  };

  const statement = (sql: string, params: unknown[] = []) => ({
    bind: (...bound: unknown[]) => statement(sql, bound),
    async first() { return run(sql, params).first ?? null; },
    async all() { return { results: run(sql, params).results ?? [] }; },
    async run() { return { meta: { changes: run(sql, params).changes ?? 0 } }; },
  });

  return { prepare: (sql: string) => statement(sql) };
}
