/**
 * 관리자 확인 API
 *
 * 홈페이지 `/admin/*` 화면의 접근 판정(`useIsAdmin`)이 `GET /api/v1/admins/me` 를 부른다.
 * 판정 근거는 D1 `admins` 표의 행이다. 로그인 토큰에는 역할이 들어 있지 않다.
 */

import { Hono } from 'hono';
import { AppType } from '../../types';
import { requireAuth } from '../../middleware/auth';
import { lookupAdmin } from '../../lib/admin-role';

const admins = new Hono<AppType>();

// 현재 로그인한 사용자가 관리자인지 확인
admins.get('/me', requireAuth, async (c) => {
  const auth = c.get('auth')!;
  const db = c.env.DB;

  try {
    const result = await lookupAdmin(db, auth.userId!);

    c.header('Cache-Control', 'no-store');
    return c.json(result);
  } catch (error) {
    console.error('관리자 확인 오류:', error);
    return c.json({ error: '관리자 확인 중 오류가 발생했습니다' }, 500);
  }
});

export default admins;
