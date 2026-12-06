/**
 * 알림함 API
 *
 * 홈페이지의 알림 종(`useNotifications`)이 부른다. 대상은 D1 `notifications` 표다.
 * 열 이름은 운영 표에 맞춘다: 읽음은 read(0/1)와 read_at 을 함께 쓰고, link 는 metadata(JSON)에 담는다.
 * 조회·읽음 처리·삭제는 로그인한 본인의 알림에만 적용한다. 요청에 실린 user_id 는 믿지 않는다.
 * 알림 생성은 관리자만 할 수 있다.
 */

import { Hono } from 'hono';
import { AppType } from '../../types';
import { requireAuth, requireAdmin } from '../../middleware/auth';

const notifications = new Hono<AppType>();

// 운영 notifications 표의 type 열이 받는 값(CHECK 제약)
const TYPES = ['system', 'alert', 'info', 'warning', 'error'];
const MAX_LIMIT = 100;

type Row = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  /** JSON 문자열. link 를 여기에 담는다 */
  metadata: string | null;
  read: number | null;
  read_at: string | null;
  created_at: string;
};

/** metadata 열(JSON 문자열)에서 link 를 꺼낸다. 형식이 깨져 있으면 없는 것으로 본다. */
function linkOf(data: string | null): string | null {
  if (!data) return null;
  try {
    const link = (JSON.parse(data) as { link?: unknown }).link;
    return typeof link === 'string' ? link : null;
  } catch {
    return null;
  }
}

function toNotification(row: Row) {
  return {
    id: row.id,
    user_id: row.user_id,
    type: row.type,
    title: row.title,
    message: row.message ?? '',
    link: linkOf(row.metadata),
    read: row.read === 1 || row.read_at !== null,
    created_at: row.created_at,
  };
}

// 내 알림 목록 (최신순)
notifications.get('/', requireAuth, async (c) => {
  const auth = c.get('auth')!;
  const requested = Number.parseInt(c.req.query('limit') ?? '', 10);
  const limit = Number.isFinite(requested) && requested > 0 ? Math.min(requested, MAX_LIMIT) : 50;

  try {
    const result = await c.env.DB
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?')
      .bind(auth.userId, limit)
      .all<Row>();

    c.header('Cache-Control', 'no-store');
    return c.json((result.results ?? []).map(toNotification));
  } catch (error) {
    console.error('알림 조회 오류:', error);
    return c.json({ error: '알림을 불러오는 중 오류가 발생했습니다' }, 500);
  }
});

// 내 알림 모두 읽음
notifications.post('/mark-all-read', requireAuth, async (c) => {
  const auth = c.get('auth')!;

  try {
    await c.env.DB
      .prepare("UPDATE notifications SET read = 1, read_at = datetime('now') WHERE user_id = ? AND (read IS NOT 1 OR read_at IS NULL)")
      .bind(auth.userId)
      .run();
    return c.json({ success: true });
  } catch (error) {
    console.error('알림 모두 읽음 오류:', error);
    return c.json({ error: '알림을 읽음 처리하는 중 오류가 발생했습니다' }, 500);
  }
});

// 알림 생성 (관리자)
notifications.post('/', requireAuth, requireAdmin, async (c) => {
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  const userId = typeof body?.user_id === 'string' ? body.user_id : '';
  const type = typeof body?.type === 'string' ? body.type : '';
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const message = typeof body?.message === 'string' ? body.message : '';
  const link = typeof body?.link === 'string' && body.link ? body.link : null;

  if (!userId || !title || !TYPES.includes(type)) {
    return c.json({ error: 'user_id, title 과 올바른 type 이 필요합니다' }, 400);
  }

  const row: Row = {
    id: crypto.randomUUID(),
    user_id: userId,
    type,
    title,
    message,
    metadata: link ? JSON.stringify({ link }) : null,
    read: 0,
    read_at: null,
    created_at: new Date().toISOString(),
  };

  try {
    await c.env.DB
      .prepare('INSERT INTO notifications (id, user_id, type, title, message, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(row.id, row.user_id, row.type, row.title, row.message, row.metadata, row.created_at)
      .run();
    return c.json(toNotification(row), 201);
  } catch (error) {
    console.error('알림 생성 오류:', error);
    return c.json({ error: '알림을 만드는 중 오류가 발생했습니다' }, 500);
  }
});

// 내 알림 읽음 처리
notifications.patch('/:id', requireAuth, async (c) => {
  const auth = c.get('auth')!;
  const body = await c.req.json<{ read?: unknown }>().catch(() => null);

  if (typeof body?.read !== 'boolean') {
    return c.json({ error: 'read 값이 필요합니다' }, 400);
  }

  try {
    const sql = body.read
      ? "UPDATE notifications SET read = 1, read_at = datetime('now') WHERE id = ? AND user_id = ?"
      : 'UPDATE notifications SET read = 0, read_at = NULL WHERE id = ? AND user_id = ?';
    const result = await c.env.DB.prepare(sql).bind(c.req.param('id'), auth.userId).run();

    if (!result.meta?.changes) {
      return c.json({ error: '알림을 찾을 수 없습니다' }, 404);
    }
    return c.json({ success: true });
  } catch (error) {
    console.error('알림 읽음 처리 오류:', error);
    return c.json({ error: '알림을 읽음 처리하는 중 오류가 발생했습니다' }, 500);
  }
});

// 내 알림 삭제
notifications.delete('/:id', requireAuth, async (c) => {
  const auth = c.get('auth')!;

  try {
    const result = await c.env.DB
      .prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), auth.userId)
      .run();

    if (!result.meta?.changes) {
      return c.json({ error: '알림을 찾을 수 없습니다' }, 404);
    }
    return c.json({ success: true });
  } catch (error) {
    console.error('알림 삭제 오류:', error);
    return c.json({ error: '알림을 삭제하는 중 오류가 발생했습니다' }, 500);
  }
});

export default notifications;
