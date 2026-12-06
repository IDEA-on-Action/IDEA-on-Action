/**
 * 관리자 판정
 *
 * 로그인 토큰에는 역할이 들어 있지 않다. 판정 근거는 D1 `admins` 표의 행 하나다.
 * `/api/v1/admins/me` 와 인증 미들웨어가 같은 규칙을 쓰도록 여기에 모은다.
 */

export type AdminLookup = { isAdmin: boolean; role: string | null };

/** `admins` 표에서 사용자의 역할을 읽는다. 조회가 실패하면 예외를 그대로 던진다. */
export async function lookupAdmin(db: D1Database, userId: string): Promise<AdminLookup> {
  const row = await db
    .prepare('SELECT role, is_super_admin FROM admins WHERE user_id = ?')
    .bind(userId)
    .first<{ role: string | null; is_super_admin: number | null }>();

  if (!row) {
    return { isAdmin: false, role: null };
  }

  // role 이 비어 있으면 표의 기본값('admin')으로 본다
  const role = row.is_super_admin === 1 ? 'super_admin' : (row.role || 'admin');
  return { isAdmin: role === 'admin' || role === 'super_admin', role };
}
