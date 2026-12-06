/**
 * 관리자 조회만 흉내 내는 D1 대역. 조회 실패나 쿼리 횟수처럼 실제 DB 로 만들기 어려운 경우에 쓴다.
 * 모르는 쿼리는 예외를 던진다. 열 이름이 맞는지는 이 대역으로 알 수 없으니 real-d1 로 확인한다.
 */

export type AdminRow = { user_id: string; role: string | null; is_super_admin: number | null; is_active?: number | null };
export type FakeState = {
  admins: AdminRow[];
  /** true 이면 모든 쿼리가 실패한다 */
  fail?: boolean;
  /** 실행된 쿼리 기록 */
  queries: string[];
};

export function createState(init: Partial<FakeState> = {}): FakeState {
  return { admins: [], queries: [], ...init };
}

type Result = { first?: unknown; results?: unknown[]; changes?: number };

export function createFakeDb(state: FakeState) {
  const run = (sql: string, p: unknown[]): Result => {
    state.queries.push(sql);
    if (state.fail) throw new Error('D1 오류');

    if (sql === 'SELECT role, is_super_admin, is_active FROM admins WHERE user_id = ?') {
      const row = state.admins.find((r) => r.user_id === p[0]);
      // is_active 를 적지 않은 행은 표의 기본값(1)으로 본다
      return { first: row ? { is_active: 1, ...row } : null };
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
